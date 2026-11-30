import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatIDR(amount: number | string | null | undefined): string {
  const n = Number(amount ?? 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatNumber(value: number | string | null | undefined, maxFrac = 2): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: maxFrac,
  }).format(n);
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---------------------------------------------------------------------------
// Unit conversion — quantities are ALWAYS stored in the item's base unit.
// The form may accept a display unit (e.g. kg) and converts before saving.
// ---------------------------------------------------------------------------

/** conversion factors to the base unit of the same dimension */
const CONVERSIONS: Record<string, Record<string, number>> = {
  // weight → gram
  gram: { gram: 1, kg: 1000 },
  kg: { gram: 0.001, kg: 1 },
  // volume → ml
  ml: { ml: 1, liter: 1000 },
  liter: { ml: 0.001, liter: 1 },
  // count units do not convert
  pcs: { pcs: 1 },
  pack: { pack: 1 },
  loyang: { loyang: 1 },
};

export const COMMON_UNITS = ["gram", "kg", "ml", "liter", "pcs", "pack", "loyang"];

/**
 * Convert a quantity from one unit to another. Throws when units are
 * incompatible (e.g. gram → pcs) so bad data can never be stored.
 */
export function convertUnit(
  quantity: number,
  fromUnit: string,
  toUnit: string
): number {
  if (fromUnit === toUnit) return quantity;
  const fromRow = CONVERSIONS[fromUnit];
  if (!fromRow || fromRow[toUnit] === undefined) {
    throw new Error(`Cannot convert from "${fromUnit}" to "${toUnit}"`);
  }
  return quantity * fromRow[toUnit];
}

/** Units compatible with the given base unit (for dropdowns). */
export function compatibleUnits(baseUnit: string): string[] {
  return Object.keys(CONVERSIONS[baseUnit] ?? { [baseUnit]: 1 });
}

export function normalizeDisplayUnit(unit: string): string {
  const u = unit.trim().toLowerCase();
  if (u === "kilogram" || u === "kg") return "kg";
  if (u === "g" || u === "gr" || u === "gram") return "gram";
  if (u === "l" || u === "liter") return "liter";
  if (u === "ml") return "ml";
  return u;
}

// ---------------------------------------------------------------------------
// Status badge styling (shared across admin & customer views)
// ---------------------------------------------------------------------------

export const STATUS_STYLES: Record<string, string> = {
  // orders
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  ready: "bg-cyan-100 text-cyan-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-700",
  // payments
  unpaid: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  refunded: "bg-gray-200 text-gray-700",
  // production
  draft: "bg-gray-100 text-gray-700",
  planned: "bg-blue-100 text-blue-800",
  in_progress: "bg-indigo-100 text-indigo-800",
  // procurement
  requested: "bg-blue-100 text-blue-800",
  ordered: "bg-indigo-100 text-indigo-800",
  partially_received: "bg-yellow-100 text-yellow-800",
  received: "bg-green-100 text-green-800",
  // consignment
  prepared: "bg-gray-100 text-gray-700",
  deposited: "bg-blue-100 text-blue-800",
  partially_sold: "bg-yellow-100 text-yellow-800",
  sold_out: "bg-green-100 text-green-800",
  settled: "bg-green-100 text-green-800",
  returned: "bg-gray-200 text-gray-700",
  // complaints
  new: "bg-yellow-100 text-yellow-800",
  in_review: "bg-blue-100 text-blue-800",
  responded: "bg-indigo-100 text-indigo-800",
  resolved: "bg-green-100 text-green-800",
  // generic
  active: "bg-green-100 text-green-800",
  inactive: "bg-gray-200 text-gray-700",
};

const STATUS_TRANSLATIONS: Record<string, string> = {
  // orders
  pending: "Menunggu Konfirmasi",
  confirmed: "Dikonfirmasi",
  processing: "Diproses",
  ready: "Siap Diambil",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  // payments
  unpaid: "Belum Bayar",
  paid: "Lunas",
  refunded: "Dikembalikan (Refund)",
  // production
  draft: "Draf",
  planned: "Direncanakan",
  in_progress: "Sedang Berjalan",
  // procurement
  requested: "Diajukan",
  ordered: "Dipesan",
  partially_received: "Diterima Sebagian",
  received: "Diterima Penuh",
  // consignment
  prepared: "Disiapkan",
  deposited: "Dititipkan",
  partially_sold: "Terjual Sebagian",
  sold_out: "Habis Terjual",
  settled: "Selesai",
  returned: "Diretur",
  // complaints
  new: "Baru",
  in_review: "Ditinjau",
  responded: "Dibalas",
  resolved: "Terselesaikan",
  // movements & inventory
  in: "Masuk (In)",
  out: "Keluar (Out)",
  adjustment: "Penyesuaian (Opname)",
  raw_material: "Bahan Baku",
  finished_goods: "Produk Jadi",
  production: "Produksi",
  production_reversal: "Batal Produksi",
  order: "Pesanan Penjualan",
  order_release: "Batal Pesanan",
  consignment_deposit: "Titip Kantin",
  consignment_return: "Retur Kantin",
  purchase: "Pembelian Bahan",
  opname: "Stock Opname",
  manual: "Penyesuaian Manual",
  active: "Aktif",
  inactive: "Nonaktif",
};

export function humanizeStatus(status: string | null | undefined): string {
  if (!status) return "-";
  if (STATUS_TRANSLATIONS[status]) {
    return STATUS_TRANSLATIONS[status];
  }
  return status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
