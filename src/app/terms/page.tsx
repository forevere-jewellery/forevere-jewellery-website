import { ContentPage } from "@/components/content-page";

export default function TermsPage() {
  return <ContentPage title="Terms of service" intro="These draft store terms explain the current Forevere Jewellery preview. The store owner should review and complete them before taking real customer orders." sections={[
    { title: "Orders and availability", paragraphs: ["Product descriptions, prices and stock shown on the website are subject to change. An order is confirmed only after the website displays an order confirmation.", "The current checkout supports Cash on Delivery. Online card, UPI and wallet payments are not enabled until a payment provider is configured."] },
    { title: "Pricing and delivery", paragraphs: ["Prices are shown in Indian rupees. Any applicable delivery charge and estimated delivery details should be shown at checkout before you place an order.", "Please check your delivery address and contact details carefully. Contact us promptly if you need help with an order."] },
    { title: "Returns and support", paragraphs: ["A final return, exchange, cancellation, warranty and delivery policy has not yet been supplied by the store owner. Please contact foreverejewellery@gmail.com before ordering if you need these details."] },
    { title: "Contact", paragraphs: ["Questions about these terms can be sent to foreverejewellery@gmail.com."] },
  ]} />;
}
