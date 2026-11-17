import RegisterForm from "@/components/auth/register-form";

export const metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream p-4">
      <RegisterForm />
    </main>
  );
}
