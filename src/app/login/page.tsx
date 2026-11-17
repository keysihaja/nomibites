import { Suspense } from "react";
import LoginForm from "@/components/auth/login-form";
import { LoadingState } from "@/components/ui/table";

export const metadata = { title: "Sign In" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream p-4">
      <Suspense fallback={<LoadingState />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
