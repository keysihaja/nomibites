/**
 * Read-only browser client for admin refresh actions.
 * Queries are serialized and sent to /api/db, which validates the session and
 * executes them with the server-side Neon connection. All writes go through
 * Server Actions instead.
 */

type Spec = {
  table: string;
  mode: "select" | "insert" | "upsert" | "update" | "delete";
  columns: string;
  options?: { count?: string; head?: boolean };
  payload?: any;
  filters: { operator: string; column: string; value: any }[];
  sorts: { column: string; ascending: boolean }[];
  limit: number | null;
  single: boolean;
  select: boolean;
};

class RemoteQueryBuilder implements PromiseLike<any> {
  private spec: Spec = {
    table: "",
    mode: "select",
    columns: "*",
    filters: [],
    sorts: [],
    limit: null,
    single: false,
    select: false,
  };

  constructor(table: string) {
    this.spec.table = table;
  }

  select(columns = "*", options?: { count?: string; head?: boolean }) {
    this.spec.select = true;
    this.spec.columns = columns;
    this.spec.options = options;
    return this;
  }

  insert(values: any) {
    this.spec.mode = "insert";
    this.spec.payload = values;
    return this;
  }

  upsert(values: any) {
    this.spec.mode = "upsert";
    this.spec.payload = values;
    return this;
  }

  update(values: any) {
    this.spec.mode = "update";
    this.spec.payload = values;
    return this;
  }

  delete() {
    this.spec.mode = "delete";
    return this;
  }

  private filter(operator: string, column: string, value: any) {
    this.spec.filters.push({ operator, column, value });
    return this;
  }

  eq(column: string, value: any) { return this.filter("eq", column, value); }
  neq(column: string, value: any) { return this.filter("neq", column, value); }
  gt(column: string, value: any) { return this.filter("gt", column, value); }
  gte(column: string, value: any) { return this.filter("gte", column, value); }
  lt(column: string, value: any) { return this.filter("lt", column, value); }
  lte(column: string, value: any) { return this.filter("lte", column, value); }
  in(column: string, value: any[]) { return this.filter("in", column, value); }

  order(column: string, options?: { ascending?: boolean }) {
    this.spec.sorts.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  limit(count: number) {
    this.spec.limit = count;
    return this;
  }

  single() {
    this.spec.single = true;
    return this;
  }

  maybeSingle() {
    this.spec.single = true;
    return this;
  }

  then<TResult1 = any, TResult2 = never>(
    onFulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onRejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return fetch("/api/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.spec),
    })
      .then((response) => response.json())
      .then(onFulfilled, onRejected);
  }
}

export function createClient() {
  return {
    from(table: string) {
      return new RemoteQueryBuilder(table);
    },
  };
}
