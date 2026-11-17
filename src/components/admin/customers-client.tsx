"use client";

import * as React from "react";
import {
  Table, THead, TH, TBody, TR, TD,
  EmptyState, PageHeader,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, Modal, Card } from "@/components/ui/card";
import { formatIDR, formatDate, humanizeStatus, STATUS_STYLES } from "@/lib/utils";
import { Users, Search, ShoppingBag, Eye, Store, Phone, Mail, MapPin } from "lucide-react";
import type { Profile, Order } from "@/types/database";

interface CustomerWithStats extends Profile {
  orders_count: number;
  total_spend: number;
}

interface CustomersClientProps {
  customers: CustomerWithStats[];
  canteenSummary: {
    totalConsignmentBatches: number;
    totalUnitsSold: number;
    totalGrossSales: number;
  };
}

export function CustomersClient({ customers, canteenSummary }: CustomersClientProps) {
  const [search, setSearch] = React.useState("");
  const [selectedCustomer, setSelectedCustomer] = React.useState<CustomerWithStats | null>(null);
  const [customerOrders, setCustomerOrders] = React.useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = React.useState(false);

  const filtered = customers.filter(
    (c) =>
      c.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone && c.phone.includes(search))
  );

  const viewCustomerOrders = async (cust: CustomerWithStats) => {
    setSelectedCustomer(cust);
    setLoadingOrders(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data } = await supabase
        .from("orders")
        .select("*")
        .eq("customer_id", cust.id)
        .order("created_at", { ascending: false });
      setCustomerOrders((data as Order[]) ?? []);
    } catch {
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Database & CRM"
        description="Database pelanggan terdaftar dari pemesanan website dan ringkasan pembeli kantin FEB."
      />

      {/* Info Notice about Kantin Walk-in Customers */}
      <div className="rounded-xl border border-caramel/30 bg-softbeige/50 p-4">
        <div className="flex items-start gap-3">
          <Store className="h-5 w-5 text-caramel mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-chocolate">
              Catatan Penjualan Kantin FEB (Anonymous / Walk-in Customer)
            </p>
            <p className="mt-0.5 text-xs text-mutedbrown">
              Sesuai proses bisnis Bites Numi, pembeli di kantin tidak dicatat dengan akun fiktif. Total produk konsinyasi terjual di kantin saat ini tercatat sebanyak{" "}
              <strong className="text-chocolate">{canteenSummary.totalUnitsSold} pcs</strong> dari{" "}
              {canteenSummary.totalConsignmentBatches} batch penitipan, dengan akumulasi omset{" "}
              <strong className="text-chocolate">{formatIDR(canteenSummary.totalGrossSales)}</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Search and count */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-mutedbrown" />
          <Input
            placeholder="Cari nama atau telepon pelanggan..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <p className="text-xs text-mutedbrown">
          Menampilkan {filtered.length} dari {customers.length} pelanggan terdaftar
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada pelanggan ditemukan"
          message="Pelanggan baru akan otomatis tercatat di sini saat melakukan pendaftaran atau pemesanan melalui website."
        />
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Nama Pelanggan</TH>
              <TH>Kontak & Alamat</TH>
              <TH>Tgl Terdaftar</TH>
              <TH>Total Pesanan</TH>
              <TH>Total Belanja</TH>
              <TH className="text-right">Aksi</TH>
            </TR>
          </THead>
          <TBody>
            {filtered.map((c) => (
              <TR key={c.id}>
                <TD>
                  <p className="font-semibold text-chocolate">{c.full_name}</p>
                  <p className="text-xs text-mutedbrown">ID: {c.id.slice(0, 8)}...</p>
                </TD>
                <TD>
                  {c.phone && (
                    <p className="text-xs text-charcoal flex items-center gap-1 font-medium">
                      <Phone className="h-3 w-3 text-caramel" /> {c.phone}
                    </p>
                  )}
                  {c.address && (
                    <p className="text-xs text-mutedbrown line-clamp-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {c.address}
                    </p>
                  )}
                  {!c.phone && !c.address && <span className="text-xs text-mutedbrown">-</span>}
                </TD>
                <TD className="text-xs text-mutedbrown">{formatDate(c.created_at)}</TD>
                <TD>
                  <span className="font-semibold text-chocolate">{c.orders_count}</span> pesanan
                </TD>
                <TD className="font-bold text-chocolate">{formatIDR(c.total_spend)}</TD>
                <TD className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => viewCustomerOrders(c)}>
                    <Eye className="h-4 w-4 mr-1" /> Riwayat
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      {/* Customer Order History Modal */}
      {selectedCustomer && (
        <Modal
          open={!!selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
          title={`Riwayat Pesanan: ${selectedCustomer.full_name}`}
          description={`Kontak: ${selectedCustomer.phone || "-"} | Total Pengeluaran: ${formatIDR(selectedCustomer.total_spend)}`}
        >
          <div className="space-y-4">
            {loadingOrders ? (
              <p className="py-6 text-center text-sm text-mutedbrown">Memuat riwayat...</p>
            ) : customerOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-mutedbrown">Belum ada pesanan.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {customerOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between rounded-lg border border-caramel/20 bg-cream/20 p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-chocolate">{ord.order_number}</p>
                      <p className="text-xs text-mutedbrown">
                        {formatDate(ord.created_at)} • Tipe: {ord.fulfillment_type}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-chocolate">{formatIDR(ord.total_amount)}</p>
                      <Badge className={STATUS_STYLES[ord.status]}>
                        {humanizeStatus(ord.status)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end pt-2">
              <Button onClick={() => setSelectedCustomer(null)}>Tutup</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
