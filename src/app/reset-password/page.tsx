import { AuthForm } from "@/components/auth-form";

export default function ResetPasswordPage() {
  return <AuthForm initialMode="login" googleOnly initialMessage="Password recovery is disabled. Continue with the Google account used for this store." />;
}
