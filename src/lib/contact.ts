/** Fallback akun Instagram resmi Nomibites bila setting toko belum diisi. */
export const DEFAULT_INSTAGRAM_USERNAME = "nomibites.id";

/** Ambil username Instagram tanpa tanda @ dari setting atau fallback bawaan. */
export function getInstagramUsername(settings?: Record<string, string>): string {
  const raw = settings?.contact_instagram?.trim() || DEFAULT_INSTAGRAM_USERNAME;
  return raw.replace(/^@+/, "").trim();
}

/** URL profil Instagram yang sudah dinormalisasi. */
export function getInstagramUrl(username: string): string {
  return `https://instagram.com/${username}`;
}
