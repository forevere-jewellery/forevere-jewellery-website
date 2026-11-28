import { ContentPage } from "@/components/content-page";

export default function ContactPage() {
  return <ContentPage title="We’re here to help" intro="Questions about a piece, an order or the store? Send us a note and include your order number if you have one." sections={[
    { title: "Customer care", paragraphs: ["Email foreverejewellery@gmail.com for product, delivery, return or account questions."] },
    { title: "Feedback and complaints", paragraphs: ["We welcome feedback about your experience. Write to foreverejewellery@gmail.com and our team will follow up."] },
  ]} />;
}
