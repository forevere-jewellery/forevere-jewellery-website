import { SiteFrame } from "@/components/site-frame";
import { createClient } from "@/lib/supabase/server";
import { hasVerifiedGoogleIdentity } from "@/lib/supabase/require-google-user";
import Link from "next/link";

export default async function AboutPage() {
  const supabase = await createClient();
  const [{ data: content }, { data: auth }] = supabase ? await Promise.all([
    supabase.from("homepage_content").select("about_us_text").eq("singleton", true).maybeSingle(),
    supabase.auth.getUser(),
  ]) : [{ data: null }, { data: { user: null } }];
  return <SiteFrame signedIn={hasVerifiedGoogleIdentity(auth.user)}><main className="about-page"><section className="about-intro"><p className="eyebrow">A LITTLE ABOUT US</p><h1>Jewellery for the <em>feeling of forever.</em></h1><div className="about-copy">{(content?.about_us_text || "We make considered, feel-good pieces that turn the everyday into something worth remembering.").split("\n").filter((paragraph: string) => paragraph.trim()).map((paragraph: string, index: number) => <p key={index}>{paragraph}</p>)}</div><Link href="/#collections" className="button button-dark">Explore the collection <span>→</span></Link></section><aside className="about-signature" aria-label="Our promise"><span className="about-signature-mark">✳</span><p>Little treasures,<br /><em>lasting stories.</em></p><span className="about-signature-caption">THOUGHTFULLY MADE · MADE TO BE KEPT</span></aside></main></SiteFrame>;
}
