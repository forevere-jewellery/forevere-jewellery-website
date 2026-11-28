import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/supabase/require-admin";

export default async function AdminFeedbackPage() {
  await requireAdmin();
  const { data, error } = await createAdminClient().from("customer_feedback").select("id,user_id,experience_rating,liked,disliked,requested_styles,created_at").order("created_at", { ascending: false }).limit(200);
  if (error) return <><p className="admin-page-intro">CUSTOMER VOICE</p><h1 className="admin-page-title">Feedback</h1><p>Feedback is not available yet. Apply the profile feedback migration in Supabase and refresh this page.</p></>;
  return <><p className="admin-page-intro">CUSTOMER VOICE</p><h1 className="admin-page-title">Customer feedback</h1><p className="admin-page-intro">A private view of customer notes and suggestions.</p><div className="admin-card-grid">{data?.length ? data.map((entry) => <article className="admin-card" key={entry.id}><span>{"★".repeat(entry.experience_rating)}{"☆".repeat(5-entry.experience_rating)} · {new Date(entry.created_at).toLocaleDateString("en-IN")}</span><strong>Customer feedback</strong><p>Liked: {entry.liked || "—"}</p><p>Could improve: {entry.disliked || "—"}</p><p>Requested styles: {entry.requested_styles || "—"}</p></article>) : <p>No feedback has arrived yet.</p>}</div></>;
}
