"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { register } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { CakeSlice } from "lucide-react";

type State = { error?: string; success?: string };

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full bg-chocolate hover:bg-chocolate/90 text-white" disabled={pending}>
      {pending ? "Membuat akun..." : "Daftar Pelanggan"}
    </Button>
  );
}

export default function RegisterForm() {
  const [state, formAction] = useFormState<State, FormData>(register, {});

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <Link href="/" className="inline-flex items-center gap-2">
          <CakeSlice className="h-8 w-8 text-caramel" />
          <span className="font-display text-3xl font-bold text-chocolate">
            Nomibites
          </span>
        </Link>
        <p className="mt-2 text-sm text-mutedbrown">
          Buat akun pelanggan untuk memesan lebih mudah
        </p>
      </div>

      <div className="rounded-2xl border border-caramel/20 bg-white p-6 shadow-card sm:p-8">
        {state.error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {state.error}
          </div>
        )}
        {state.success && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700">
            {state.success}
          </div>
        )}
        <form action={formAction} className="space-y-4">
          <Field label="Nama Lengkap" required>
            <Input name="fullName" placeholder="Nama kamu" autoComplete="name" required />
          </Field>
          <Field label="Alamat Email" required>
            <Input
              type="email"
              name="email"
              placeholder="nama@email.com"
              autoComplete="email"
              required
            />
          </Field>
          <Field label="Nomor WhatsApp / HP" hint="Opsional, untuk koordinasi pesanan">
            <Input name="phone" placeholder="0812-3998-2218" autoComplete="tel" />
          </Field>
          <Field label="Kata Sandi" required hint="Minimal 8 karakter">
            <Input
              type="password"
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Field>
          <Field label="Konfirmasi Kata Sandi" required>
            <Input
              type="password"
              name="confirmPassword"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Field>
          <SubmitBtn />
        </form>

        <p className="mt-4 text-center text-xs text-mutedbrown">
          Sudah memiliki akun?{" "}
          <Link href="/login" className="font-semibold text-caramel hover:underline">
            Masuk Sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
