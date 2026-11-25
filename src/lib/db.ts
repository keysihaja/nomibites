import "server-only";

import { Client, type QueryResult } from "pg";

export type DbResult<T = any> = {
  rows: T[];
  count?: number;
};

/**
 * Neon's Vercel integration injects several connection-string names depending
 * on the plan and region. Accept any of them so the app keeps working if
 * `DATABASE_URL` is not the one that is present.
 */
export function getDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.POSTGRES_PRISMA_URL
  );
}

export function hasDatabase(): boolean {
  return Boolean(getDatabaseUrl());
}

/** Run a single parameterized query against Neon. */
export async function query<T = any>(
  sql: string,
  params: any[] = [],
  userId: string | null = null
): Promise<DbResult<T>> {
  const url = getDatabaseUrl();
  if (!url) {
    throw new Error(
      "Koneksi database belum dikonfigurasi. Set DATABASE_URL atau POSTGRES_URL di Vercel."
    );
  }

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
