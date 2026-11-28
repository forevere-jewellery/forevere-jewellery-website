import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Forevere Jewellery — Little treasures. Lasting stories.",
  description: "Thoughtful jewellery for all the moments that make you, you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
