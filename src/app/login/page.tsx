import { AuthForm } from "@/components/auth-form";
export default function LoginPage() { return <AuthForm initialMode="login" phoneEnabled={process.env.PHONE_OTP_PROVIDER === "supabase"} />; }
