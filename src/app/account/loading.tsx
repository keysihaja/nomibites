import { LoadingState } from "@/components/ui/table";

export default function AccountLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream">
      <LoadingState label="Memuat data akun pelanggan..." />
    </main>
  );
}
