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
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Creating account..." : "Create Account"}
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
          Create your customer account
        </p>
      </div>

      <div className="rounded-xl border border-caramel/20 bg-white p-6 shadow-card sm:p-8">
        {state.error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {state.error}
          </div>
        )}
        {state.success && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {state.success}
          </div>
        )}
        <form action={formAction} className="space-y-4">
          <Field label="Full Name" required>
            <Input name="fullName" placeholder="Your name" required />
          </Field>
          <Field label="Email" required>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </Field>
          <Field label="Phone Number" hint="So we can reach you about your order">
            <Input name="phone" placeholder="08xx-xxxx-xxxx" />
          </Field>
          <Field label="Password" required hint="Minimum 6 characters">
            <Input type="password" name="password" required minLength={6} />
          </Field>
          <Field label="Confirm Password" required>
            <Input type="password" name="confirmPassword" required minLength={6} />
          </Field>
          <SubmitBtn />
        </form>
        <p className="mt-4 text-center text-sm text-mutedbrown">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-caramel hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
