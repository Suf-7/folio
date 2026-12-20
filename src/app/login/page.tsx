import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="folio-shell py-16">Loading sign in…</div>}>
      <LoginForm />
    </Suspense>
  );
}
