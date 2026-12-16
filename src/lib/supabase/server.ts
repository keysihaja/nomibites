import "server-only";

import { cookies } from "next/headers";
import { query } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/session";
import { syncCustomerToGoogleSheets, syncFinanceToGoogleSheets } from "@/lib/google-sheets";

/** Drop-in replacement for the Supabase server client, backed by Neon Postgres. */

type Filter = { column: string; operator: string; value: any };
type Sort = { column: string; ascending: boolean };
type Relation = { name: string; columns: string };

const qi = (identifier: string) => `"${identifier.replace(/"/g, '""')}"`;

function parseColumns(input: string): { sql: string; relations: Relation[] } {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of input) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());

  const relations: Relation[] = [];
  const plain: string[] = [];
  for (const part of parts) {
    const match = part.match(/^([A-Za-z_][A-Za-z0-9_]*)\((.*)\)$/);
    if (match) {
      relations.push({
        name: match[1],
        columns: match[2].trim() === "*" ? "*" : match[2].trim(),
      });
    } else {
      plain.push(part);
    }
  }

  const sql =
    plain.length === 0 || plain.includes("*")
      ? "*"
      : plain.map((column) => qi(column)).join(", ");
  return { sql, relations };
}

async function findForeignKey(mainTable: string, relatedTable: string) {
  const { rows } = await query<any>(
    `select tc.table_name as source, kcu.column_name as from_col,
            ccu.table_name as target, ccu.column_name as to_col
     from information_schema.table_constraints tc
     join information_schema.key_column_usage kcu
       on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
     join information_schema.constraint_column_usage ccu
       on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
     where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'
       and ((tc.table_name = $1 and ccu.table_name = $2)
         or (tc.table_name = $2 and ccu.table_name = $1))
     limit 1`,
    [mainTable, relatedTable]
  );
  return rows[0] ?? null;
}

async function attachRelations(
  table: string,
  rows: any[],
  relations: Relation[]
): Promise<any[]> {
  if (!rows.length) return rows;

  for (const relation of relations) {
    const fk = await findForeignKey(table, relation.name);
    if (!fk) continue;

    const mainColumn = fk.source === table ? fk.from_col : fk.to_col;
    const relatedColumn = fk.source === table ? fk.to_col : fk.from_col;
    const ids = Array.from(
      new Set(rows.map((row) => row[mainColumn]).filter((v) => v != null))
    );
    if (!ids.length) continue;

    const columns =
      relation.columns === "*"
        ? "*"
        : `${relation.columns}, ${qi(relatedColumn)}`;
    const { rows: related } = await query<any>(
      `select ${columns} from public.${qi(relation.name)} where ${qi(relatedColumn)} = any($1::uuid[])`,
      [ids]
    );

    const grouped = new Map<string, any[]>();
    for (const row of related) {
      const key = String(row[relatedColumn]);
      if (relation.columns !== "*") delete row[relatedColumn];
      grouped.set(key, [...(grouped.get(key) ?? []), row]);
    }

    for (const row of rows) {
      const key = String(row[mainColumn]);
      row[relation.name] =
        fk.source === table ? grouped.get(key)?.[0] ?? null : grouped.get(key) ?? [];
    }
  }

  return rows;
}

class NeonQueryBuilder implements PromiseLike<any> {
  private columns = "*";
  private relations: Relation[] = [];
  private filters: Filter[] = [];
  private sorts: Sort[] = [];
  private rowLimit: number | null = null;
  private payload: any = undefined;
  private mode: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private selectCalled = false;
  private selectOptions: { count?: string; head?: boolean } = {};
  private singleRow = false;

  constructor(
    private readonly table: string,
    private readonly userId: string | null
  ) {}

  select(columns = "*", options?: { count?: string; head?: boolean }) {
    this.columns = columns;
    this.selectCalled = true;
    if (options) this.selectOptions = options;
    return this;
  }

  insert(values: any) {
    this.payload = values;
    this.mode = "insert";
    return this;
  }

  upsert(values: any) {
    this.payload = values;
    this.mode = "upsert";
    return this;
  }

  update(values: any) {
    this.payload = values;
    this.mode = "update";
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  private filter(operator: string, column: string, value: any) {
    this.filters.push({ column, operator, value });
    return this;
  }

  eq(column: string, value: any) { return this.filter("eq", column, value); }
  neq(column: string, value: any) { return this.filter("neq", column, value); }
  gt(column: string, value: any) { return this.filter("gt", column, value); }
  gte(column: string, value: any) { return this.filter("gte", column, value); }
  lt(column: string, value: any) { return this.filter("lt", column, value); }
  lte(column: string, value: any) { return this.filter("lte", column, value); }

  in(column: string, values: any[]) {
    return this.filter("in", column, values);
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.sorts.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  limit(count: number) {
    this.rowLimit = count;
    return this;
  }

  single() {
    this.singleRow = true;
    return this;
  }

  maybeSingle() {
    this.singleRow = true;
    return this;
  }

  private buildWhere(params: any[]) {
    if (!this.filters.length) return "";
    const clauses: string[] = [];
    for (const filter of this.filters) {
      const column = qi(filter.column);
      if (filter.operator === "in") {
        const values = Array.isArray(filter.value) ? filter.value : [filter.value];
        if (!values.length) {
          clauses.push("false");
          continue;
        }
        params.push(values);
        clauses.push(`${column} = any($${params.length})`);
        continue;
      }
      if (filter.value === null) {
        clauses.push(
          filter.operator === "neq" ? `${column} is not null` : `${column} is null`
        );
        continue;
      }
      const operator = (
        { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=" } as Record<string, string>
      )[filter.operator] ?? "=";
      params.push(filter.value);
      clauses.push(`${column} ${operator} $${params.length}`);
    }
    return ` where ${clauses.join(" and ")}`;
  }

  async execute(): Promise<any> {
    try {
      const parsed = parseColumns(this.columns);
      this.relations = parsed.relations;
      const params: any[] = [];
      const where = this.buildWhere(params);
      const order =
        this.sorts.length > 0
          ? ` order by ${this.sorts
              .map((sort) => `${qi(sort.column)} ${sort.ascending ? "asc" : "desc"}`)
              .join(", ")}`
          : "";
      const limitSql = this.rowLimit != null ? ` limit ${Math.max(0, this.rowLimit)}` : "";
      const returning = this.selectCalled
        ? ` returning ${parsed.sql === "*" ? "*" : parsed.sql}`
        : "";
      const table = `public.${qi(this.table)}`;

      let sql: string;

      if (this.mode === "select") {
        if (this.selectOptions.count === "exact" && this.selectOptions.head) {
          sql = `select count(*)::int as count from ${table}${where}`;
          const result = await query<any>(sql, params, this.userId);
          return { data: null, count: result.rows[0]?.count ?? 0, error: null, status: 200 };
        }
        sql = `select ${parsed.sql} from ${table}${where}${order}${limitSql}`;
      } else if (this.mode === "insert" || this.mode === "upsert") {
        const records = Array.isArray(this.payload) ? this.payload : [this.payload];
        if (!records.length) return { data: [], error: null, status: 201 };
        const keys = Array.from(new Set(records.flatMap((record) => Object.keys(record))));
        const valuesSql = records
          .map(
            (record) =>
              `(${keys
                .map((key) => {
                  params.push(record[key] ?? null);
                  return `$${params.length}`;
                })
                .join(", ")})`
          )
          .join(", ");
        const conflictKeys = keys.includes("id") ? ["id"] : keys.includes("key") ? ["key"] : [];
        const conflictSql = this.mode === "upsert" && conflictKeys.length
          ? ` on conflict (${conflictKeys.map(qi).join(", ")}) do update set ${keys
              .filter((key) => !conflictKeys.includes(key))
              .map((key) => `${qi(key)} = excluded.${qi(key)}`)
              .join(", ")}`
          : this.mode === "upsert"
            ? " on conflict do nothing"
            : "";
        sql = `insert into ${table} (${keys.map(qi).join(", ")}) values ${valuesSql}${conflictSql}${returning}`;
      } else if (this.mode === "update") {
        const keys = Object.keys(this.payload ?? {});
        const assignments = keys
          .map((key) => {
            params.push(this.payload[key]);
            return `${qi(key)} = $${params.length}`;
          })
          .join(", ");
        sql = `update ${table} set ${assignments}${where}${returning}`;
      } else {
        sql = `delete from ${table}${where}${returning}`;
      }

      const result = await query<any>(sql, params, this.userId);
      let rows = result.rows;

      if (this.mode === "insert" && this.table === "financial_transactions") {
        const recordsToSync = rows.length
          ? rows
          : Array.isArray(this.payload)
            ? this.payload
            : this.payload
              ? [this.payload]
              : [];
        for (const row of recordsToSync) {
          void syncFinanceToGoogleSheets(row);
        }
      }

      if (
        this.selectCalled &&
        (this.mode === "select" || this.mode === "insert" || this.mode === "upsert" ||
          this.mode === "update" || this.mode === "delete") &&
        parsed.relations.length
      ) {
        rows = await attachRelations(this.table, rows, parsed.relations);
      }

      const data = this.singleRow ? rows[0] ?? null : rows;
      return { data, count: result.count, error: null, status: 200 };
    } catch (error: any) {
      return {
        data: this.singleRow ? null : [],
        error: { message: error?.message ?? String(error) },
        count: null,
        status: 500,
      };
    }
  }

  then<TResult1 = any, TResult2 = never>(
    onFulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onRejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onFulfilled, onRejected);
  }
}

function currentUserId(): string | null {
  try {
    return cookies().get(SESSION_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

function storeUserId(id: string | null) {
  try {
    const jar = cookies();
    if (id) {
      jar.set(SESSION_COOKIE, id, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    } else {
      jar.delete(SESSION_COOKIE);
    }
  } catch {
    // Called from a Server Component — cookies can only be written in actions.
  }
}

const auth = {
  async getUser() {
    const id = currentUserId();
    if (!id) return { data: { user: null }, error: null };
    const { rows } = await query<any>(
      "select id, email from auth.users where id = $1::uuid",
      [id],
      id
    );
    return { data: { user: rows[0] ?? null }, error: null };
  },

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    try {
      const { rows } = await query<any>(
        `select id, email from auth.users
         where email = $1 and password_hash = crypt($2, password_hash)`,
        [email, password]
      );
      const user = rows[0];
      if (!user) {
        return { data: { user: null, session: null }, error: { message: "Email atau password salah." } };
      }
      storeUserId(user.id);
      return { data: { user, session: { access_token: "neon-local" } }, error: null };
    } catch (error: any) {
      return { data: { user: null, session: null }, error: { message: error.message } };
    }
  },

  async signUp({
    email,
    password,
    options,
  }: {
    email: string;
    password: string;
    options?: { data?: Record<string, any> };
  }) {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await query<any>(
        "select id from auth.users where lower(email) = $1::text limit 1",
        [normalizedEmail]
      );
      if (existing.rows.length > 0) {
        return {
          data: { user: null, session: null },
          error: { message: "Email sudah terdaftar. Silakan masuk dengan akun Anda." },
        };
      }

      const fullName = String(options?.data?.full_name ?? normalizedEmail.split("@")[0]);
      const phone = options?.data?.phone ? String(options.data.phone) : null;
      const { rows } = await query<any>(
        `insert into auth.users (email, password_hash, raw_user_meta_data)
         values ($1::text, crypt($2::text, gen_salt('bf')), jsonb_build_object('full_name', $3::text, 'phone', $4::text))
         returning id, email`,
        [normalizedEmail, password, fullName, phone]
      );
      const user = rows[0];
      if (!user) {
        return {
          data: { user: null, session: null },
          error: { message: "Email sudah terdaftar. Silakan masuk." },
        };
      }
      // Role is forced to customer here; form input can never escalate to admin.
      await query(
        `insert into public.profiles (id, full_name, phone, role)
         values ($1::uuid, $2::text, $3::text, 'customer')
         on conflict (id) do update set full_name = $2::text, phone = coalesce($3::text, profiles.phone)`,
        [user.id, fullName, phone],
        user.id
      );
      void syncCustomerToGoogleSheets({
        id: user.id,
        full_name: fullName,
        email: normalizedEmail,
        phone,
        address: null,
        role: "customer",
        created_at: new Date().toISOString(),
      });
      storeUserId(user.id);
      return { data: { user, session: { access_token: "neon-local" } }, error: null };
    } catch (error: any) {
      return { data: { user: null, session: null }, error: { message: error.message } };
    }
  },

  async signOut() {
    storeUserId(null);
    return { error: null };
  },
};

export function createClient() {
  const userId = currentUserId();
  return {
    from(table: string) {
      return new NeonQueryBuilder(table, userId);
    },
    async rpc(name: string, args: Record<string, any> = {}) {
      const params: any[] = [];
      const placeholders = Object.values(args).map((value) => {
        params.push(value);
        return `$${params.length}`;
      });
      try {
        const { rows } = await query<any>(
          `select public.${qi(name)}(${placeholders.join(", ")}) as result`,
          params,
          userId
        );
        return { data: rows[0]?.result ?? null, error: null };
      } catch (error: any) {
        return { data: null, error: { message: error.message } };
      }
    },
    auth,
  };
}

/** Replay a serialized query spec coming from the browser API route. */
export async function runQuerySpec(spec: any, userId: string | null) {
  const builder = new NeonQueryBuilder(spec.table, userId);

  if (spec.select) {
    builder.select(spec.columns ?? "*", spec.options);
  }
  if (spec.payload !== undefined) {
    if (spec.mode === "insert") builder.insert(spec.payload);
    else if (spec.mode === "upsert") builder.upsert(spec.payload);
    else if (spec.mode === "update") builder.update(spec.payload);
  } else if (spec.mode === "delete") {
    builder.delete();
  }

  for (const filter of spec.filters ?? []) {
    const method = filter.operator;
    if (typeof (builder as any)[method] === "function") {
      (builder as any)[method](filter.column, filter.value);
    }
  }
  for (const sort of spec.sorts ?? []) {
    builder.order(sort.column, { ascending: sort.ascending });
  }
  if (spec.limit != null) builder.limit(spec.limit);
  if (spec.single) builder.single();

  return builder.execute();
}
