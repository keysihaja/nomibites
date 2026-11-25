import "server-only";

import { Client, type QueryResult } from "pg";

export type DbResult<T = any> = {
  rows: T[];
  count?: number;
};

/** Run a single parameterized query against Neon. */
export async function query<T = any>(
  sql: string,
  params: any[] = [],
  userId: string | null = null
): Promise<DbResult<T>> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum dikonfigurasi");

  const client = new Client({
    connectionString: url,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query("select set_config('app.current_user_id', $1, false)", [
      userId ?? "",
    ]);
    const result: QueryResult = await client.query(sql, params);

    // pg returns numeric as string and dates as Date; normalize to match the
    // shapes the existing UI expects from Supabase.
    const fields = result.fields ?? [];
    const rows = result.rows.map((row) => {
      const out: any = { ...row };
      for (const field of fields) {
        const value = out[field.name];
        if (value instanceof Date) {
          out[field.name] = value.toISOString();
        } else if (
          typeof value === "string" &&
          [20, 21, 23, 1700].includes(field.dataTypeID)
        ) {
          out[field.name] = value === "" ? null : Number(value);
        }
      }
      return out;
    });

    return { rows, count: result.rowCount ?? undefined };
  } finally {
    await client.end();
  }
}
