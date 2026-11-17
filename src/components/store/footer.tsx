import Link from "next/link";
import { CakeSlice, Instagram, Phone, MapPin, Heart } from "lucide-react";

interface StoreFooterProps {
  settings?: Record<string, string>;
}

export function StoreFooter({ settings = {} }: StoreFooterProps) {
  const whatsapp = settings.contact_whatsapp || "";
  const instagram = settings.contact_instagram || "";
  const address = settings.contact_address || "Tembalang, Semarang (Dekat Kampus UNDIP)";

  return (
    <footer className="border-t border-caramel/20 bg-chocolate text-cream">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand Intro */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <CakeSlice className="h-6 w-6 text-caramel" />
              <span className="font-display text-2xl font-bold tracking-tight text-cream">
                Nomibites
              </span>
            </div>
            <p className="font-display italic text-caramel text-base">
              &quot;Sweet Moments, Baked with Love.&quot;
            </p>
            <p className="text-xs text-cream/70 max-w-sm leading-relaxed">
              Bisnis bakery UMKM Bites Numi menyajikan aneka dessert homemade seperti Fudge Brownies Choco Chip,
              Fudge Brownies Oreo, dan Cookies lezat favorit mahasiswa FEB UNDIP dan warga Semarang.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-caramel">
              Navigasi
            </h4>
            <ul className="space-y-2 text-xs text-cream/80">
              <li>
                <Link href="/" className="hover:text-caramel transition">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/catalog" className="hover:text-caramel transition">
                  Menu & Katalog Produk
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-caramel transition">
                  Kontak & Lokasi
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-caramel transition">
                  Kirim Komplain & Masukan
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-caramel transition">
                  Masuk Akun Pelanggan
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-caramel">
              Kontak Kami
            </h4>
            <div className="space-y-2 text-xs text-cream/80">
              {whatsapp && (
                <a
                  href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-caramel transition"
                >
                  <Phone className="h-3.5 w-3.5 text-caramel" />
                  <span>WhatsApp: {whatsapp}</span>
                </a>
              )}
              {instagram && (
                <a
                  href={`https://instagram.com/${instagram.replace("@", "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-caramel transition"
                >
                  <Instagram className="h-3.5 w-3.5 text-caramel" />
                  <span>@{instagram.replace("@", "")}</span>
                </a>
              )}
              <div className="flex items-start gap-2 pt-1 text-cream/70">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-caramel mt-0.5" />
                <span>{address}</span>
              </div>
              <p className="pt-1 text-[11px] text-caramel">
                ★ Tersedia langsung di Kantin FEB UNDIP
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-cream/50 gap-2">
          <p>© {new Date().getFullYear()} Nomibites • Bites Numi Bakery. Seluruh hak cipta dilindungi.</p>
          <p className="flex items-center gap-1">
            Made with <Heart className="h-3.5 w-3.5 text-caramel fill-caramel" /> for dessert lovers.
          </p>
        </div>
      </div>
    </footer>
  );
}
