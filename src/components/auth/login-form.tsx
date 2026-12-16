"use client";

import * as React from "react";
import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { login } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { CakeSlice, Eye, EyeOff, ShieldCheck } from "lucide-react";

type State = { error?: string; success?: string };

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full bg-chocolate hover:bg-chocolate/90 text-white" disabled={pending}>
      {pending ? "Memproses Masuk..." : "Masuk ke Akun"}
    </Button>
  );
}

export default function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const [showPassword, setShowPassword] = React.useState(false);
  const [state, formAction] = useFormState<State, FormData>(
    async (prev, fd) => {
      fd.append("next", next);
      return login(prev, fd);
    },
    {}
  );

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
          Masuk ke akun Nomibites Bakery
        </p>
      </div>

      <div className="rounded-2xl border border-caramel/20 bg-white p-6 shadow-card sm:p-8">
        {state.error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {state.error}
          </div>
        )}
        {searchParams.get("registered") === "1" && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-700">
            Pendaftaran berhasil! Silakan masuk ke akun Anda.
          </div>
        )}
        <form action={formAction} className="space-y-4">
          <Field label="Alamat Email" required>
            <Input type="email" name="email" placeholder="nama@email.com" required />
          </Field>
          <Field label="Kata Sandi" required>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="••••••••"
                required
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
          <SubmitBtn />
        </form>

        <div className="mt-4 pt-4 border-t border-cream-dark">
          <Link href="/admin">
            <Button
              type="button"
              variant="outline"
              className="w-full border-caramel/40 text-chocolate hover:bg-cream text-xs gap-1.5"
            >
              <ShieldCheck className="h-4 w-4 text-caramel" />
              Masuk Langsung ke Panel Admin (Client Review)
            </Button>
          </Link>
        </div>

        <p className="mt-4 text-center text-xs text-mutedbrown">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-caramel hover:underline">
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
