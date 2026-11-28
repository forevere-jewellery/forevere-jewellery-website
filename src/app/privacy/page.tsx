import { ContentPage } from "@/components/content-page";

export default function PrivacyPage() {
  return <ContentPage title="Privacy policy" intro="This draft describes the information the current store features may use. The store owner must confirm the actual providers, retention periods and legal contact before launch." sections={[
    { title: "Information used to provide the store", paragraphs: ["When you create an account or place an order, the store may process your name, email address, phone number, delivery address, cart, order and support details.", "Authentication, catalogue and order data are stored in the configured Supabase project. The store uses account and security cookies to keep you signed in and protect account actions."] },
    { title: "Payments", paragraphs: ["Cash on Delivery is currently enabled. Online payments are not available in this build, so the store does not collect card details through its checkout."] },
    { title: "Use and sharing", paragraphs: ["Information is used to operate accounts, deliver orders, prevent abuse and answer support requests. Information may be handled by the infrastructure providers configured by the store owner to provide these services."] },
    { title: "Your choices and contact", paragraphs: ["Contact foreverejewellery@gmail.com to ask about your account information or request help. Before launch, the store owner should add verified data-retention, deletion, complaint and privacy-contact procedures."] },
  ]} />;
}
