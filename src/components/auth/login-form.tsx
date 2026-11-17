"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { login } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { CakeSlice } from "lucide-react";

type State = { error?: string; success?: string };

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Signing in..." : "Sign In"}
    </Button>
  );
}

export default function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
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
          Sign in to your account
        </p>
      </div>

      <div className="rounded-xl border border-caramel/20 bg-white p-6 shadow-card sm:p-8">
        {state.error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {state.error}
          </div>
        )}
        {searchParams.get("registered") === "1" && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            Registration successful. Please log in.
          </div>
        )}
        <form action={formAction} className="space-y-4">
          <Field label="Email" required>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </Field>
          <Field label="Password" required>
            <Input type="password" name="password" placeholder="••••••••" required />
          </Field>
          <SubmitBtn />
        </form>
        <p className="mt-4 text-center text-sm text-mutedbrown">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-medium text-caramel hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
