"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/table";

export default function AccountError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Account page error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream p-4">
      <div className="w-full max-w-lg rounded-2xl border border-caramel/20 bg-white p-6 shadow-card">
        <ErrorState
          message="Data akun belum dapat dimuat. Periksa koneksi lalu coba lagi."
          onRetry={reset}
        />
      </div>
    </main>
  );
}
