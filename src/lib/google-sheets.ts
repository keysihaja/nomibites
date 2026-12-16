import "server-only";

import { query, hasDatabase } from "@/lib/db";

export const NOMIBITES_SPREADSHEET_ID = "11yj_DuNilr2Yifs81Jn_Ll4dkCUUStJ1Q3Oo47GvRk4";

export const CUSTOMER_SHEET_NAME = "Data Pelanggan";
export const FINANCE_SHEET_NAME = "Data Keuangan";

export interface SheetCustomerRow {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  role?: string | null;
  created_at?: string | null;
}

export interface SheetFinanceRow {
  id?: string | null;
  transaction_date?: string | null;
  transaction_type: string;
  source?: string | null;
  category: string;
  amount: number | string;
  reference_type?: string | null;
  reference_id?: string | null;
  description?: string | null;
  created_at?: string | null;
}

function formatTs(value?: string | null): string {
  const d = value ? new Date(value) : new Date();
  if (Number.isNaN(d.getTime())) return String(value ?? "");
  return d.toISOString().replace("T", " ").slice(0, 19);
}

function formatSource(source?: string | null): string {
  switch (source) {
    case "sales":
      return "Penjualan";
    case "consignment":
      return "Konsinyasi";
    case "procurement":
      return "Pembelian Bahan";
    case "manual":
      return "Input Manual";
    default:
      return source || "-";
  }
}

export function formatCustomerRow(c: SheetCustomerRow): (string | number)[] {
  return [
    c.id,
    c.full_name || "-",
    c.email || "-",
    c.phone || "-",
    c.address || "-",
    c.role || "customer",
    formatTs(c.created_at),
  ];
}

export function formatFinanceRow(tx: SheetFinanceRow): (string | number)[] {
  const ref =
    tx.reference_type && tx.reference_id
      ? `${tx.reference_type}:${tx.reference_id}`
      : tx.reference_type || tx.reference_id || "-";

  return [
    tx.id || "-",
    (tx.transaction_date || new Date().toISOString()).slice(0, 10),
    tx.transaction_type === "income" ? "Pemasukan" : "Pengeluaran",
    formatSource(tx.source),
    tx.category || "-",
    Number(tx.amount) || 0,
    ref,
    tx.description || "-",
    formatTs(tx.created_at),
  ];
}

export async function getGoogleSheetsWebhookUrl(): Promise<string | null> {
  const envUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
  if (envUrl) return envUrl;

  if (!hasDatabase()) return null;
  try {
    const { rows } = await query<{ value: string }>(
      "select value from public.site_settings where key = 'google_sheets_webhook_url' limit 1"
    );
    const dbUrl = rows[0]?.value?.trim();
    return dbUrl || null;
  } catch {
    return null;
  }
}

async function postToWebhook(payload: Record<string, any>): Promise<boolean> {
  try {
    const webhookUrl = await getGoogleSheetsWebhookUrl();
    if (!webhookUrl) return false;

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        spreadsheetId: NOMIBITES_SPREADSHEET_ID,
        ...payload,
      }),
      signal: AbortSignal.timeout(6000),
    });
    return res.ok;
  } catch (err) {
    console.error("Google Sheets webhook sync failed:", err);
    return false;
  }
}

export async function syncCustomerToGoogleSheets(customer: SheetCustomerRow): Promise<boolean> {
  return postToWebhook({
    action: "append_customer",
    sheetName: CUSTOMER_SHEET_NAME,
    row: formatCustomerRow(customer),
  });
}

export async function syncFinanceToGoogleSheets(tx: SheetFinanceRow): Promise<boolean> {
  return postToWebhook({
    action: "append_finance",
    sheetName: FINANCE_SHEET_NAME,
    row: formatFinanceRow(tx),
  });
}

export async function syncAllDatabaseToGoogleSheets(): Promise<{
  success?: string;
  error?: string;
}> {
  const webhookUrl = await getGoogleSheetsWebhookUrl();
  if (!webhookUrl) {
    return {
      error:
        "URL Webhook Google Apps Script belum diisi. Simpan URL Web App terlebih dahulu di bawah ini.",
    };
  }
  if (!hasDatabase()) {
    return { error: "Database PostgreSQL belum terhubung." };
  }

  try {
    const [custRes, finRes] = await Promise.all([
      query<SheetCustomerRow>(`
        select p.id, p.full_name, u.email, p.phone, p.address, p.role, p.created_at
        from public.profiles p
        left join auth.users u on u.id = p.id
        order by p.created_at asc
      `),
      query<SheetFinanceRow>(`
        select id, transaction_date, transaction_type, source, category, amount,
               reference_type, reference_id, description, created_at
        from public.financial_transactions
        order by transaction_date asc, created_at asc
      `),
    ]);

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "sync_all",
        spreadsheetId: NOMIBITES_SPREADSHEET_ID,
        customerSheetName: CUSTOMER_SHEET_NAME,
        financeSheetName: FINANCE_SHEET_NAME,
        customers: custRes.rows.map(formatCustomerRow),
        finances: finRes.rows.map(formatFinanceRow),
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return { error: `Gagal mengirim ke Google Sheets (HTTP ${res.status}).` };
    }

    return {
      success: `Sinkronisasi berhasil: ${custRes.rows.length} data pelanggan dan ${finRes.rows.length} transaksi keuangan dikirim ke Spreadsheet.`,
    };
  } catch (err: any) {
    return {
      error: err?.message || "Gagal menyinkronkan data ke Google Spreadsheet.",
    };
  }
}
