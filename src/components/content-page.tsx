import Link from "next/link";
import { SiteFrame } from "@/components/site-frame";

export type ContentSection = { title: string; paragraphs: string[] };

export function ContentPage({ title, intro, sections }: { title: string; intro: string; sections: ContentSection[] }) {
  return <SiteFrame signedIn={false}><main className="content-page"><Link className="text-link" href="/">← Back to the store</Link><p className="eyebrow">FOREVERE JEWELLERY</p><h1>{title}</h1><p className="content-intro">{intro}</p><div className="content-sections">{sections.map((section) => <section key={section.title}><h2>{section.title}</h2>{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>)}</div></main></SiteFrame>;
}
