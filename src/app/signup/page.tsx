import { AuthForm } from "@/components/auth-form";
export default function SignupPage() { return <AuthForm initialMode="signup" phoneEnabled={process.env.PHONE_OTP_PROVIDER === "supabase"} />; }
