"use client";

import * as React from "react";
import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { register } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { CakeSlice, Eye, EyeOff } from "lucide-react";

type State = { error?: string; success?: string };

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      className="w-full bg-chocolate text-white hover:bg-chocolate/90"
      disabled={pending}
    >
      {pending ? "Mendaftarkan Akun..." : "Daftar Akun Baru"}
    </Button>
  );
}

export default function RegisterForm() {
  const [state, formAction] = useFormState<State, FormData>(register, {});
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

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
          Daftar akun pelanggan Nomibites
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
            <Input name="fullName" placeholder="Nama" required />
          </Field>
          <Field label="Alamat Email" required>
            <Input
              type="email"
              name="email"
              placeholder="contoh@gmail.com"
              required
            />
          </Field>
          <Field
            label="Nomor WhatsApp / HP"
            hint="Untuk info pesanan & pengiriman"
          >
            <Input name="phone" placeholder="0812-3456-7890" />
          </Field>
          <Field label="Kata Sandi" required hint="Minimal 6 karakter">
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={6}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-mutedbrown transition-colors hover:text-chocolate"
                aria-label={
                  showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                }
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </Field>
          <Field label="Konfirmasi Kata Sandi" required>
            <div className="relative">
              <Input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                required
                minLength={6}
                placeholder="••••••••"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-mutedbrown transition-colors hover:text-chocolate"
                aria-label={
                  showConfirmPassword
                    ? "Sembunyikan konfirmasi kata sandi"
                    : "Tampilkan konfirmasi kata sandi"
                }
                aria-pressed={showConfirmPassword}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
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
