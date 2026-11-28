import { AdminPaymentMethods } from "@/components/admin-payment-methods";
import { createClient } from "@/lib/supabase/server";
import type { PaymentMethod } from "@/types/database";
export default async function AdminPaymentsPage() {
  const supabase = await createClient(); const { data } = supabase ? await supabase.from("payment_methods").select("*").order("name") : { data: [] };
  return <><p className="admin-page-intro">CHECKOUT</p><h1 className="admin-page-title">Payment methods</h1><AdminPaymentMethods initial={(data ?? []) as PaymentMethod[]} /></>;
}
