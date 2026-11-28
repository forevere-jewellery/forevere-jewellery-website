import { ContentPage } from "@/components/content-page";

export default function ShippingPage() {
  return <ContentPage title="Shipping & returns" intro="We want every piece to arrive safely and feel just right. These store-specific delivery and return details still need to be confirmed by the Forevere team." sections={[
    { title: "Shipping", paragraphs: ["Delivery availability and timing depend on your location. Any delivery cost and estimate should be shown during checkout before an order is placed.", "For delivery questions, email foreverejewellery@gmail.com with your order number."] },
    { title: "Returns and exchanges", paragraphs: ["The store owner has not yet provided a confirmed return, exchange, cancellation or damaged-item policy. Please email foreverejewellery@gmail.com before ordering if you need to check eligibility."] },
  ]} />;
}
