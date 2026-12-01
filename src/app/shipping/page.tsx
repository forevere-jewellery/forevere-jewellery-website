import { ContentPage } from "@/components/content-page";

export default function ShippingPage() {
  return <ContentPage title="Shipping & returns" intro="We want every piece to arrive safely and feel just right. Here is how delivery and returns work at Forevere Jewellery." sections={[
    { title: "Shipping", paragraphs: ["Delivery is available to locations shown at checkout. The delivery estimate and any charge will be displayed before you place an order. Shipping is complimentary on orders of ₹499 or more; a ₹100 shipping fee applies below ₹499.", "Please check your address and phone number before ordering. For a delay, delivery question or address correction, email foreverejewellery@gmail.com with your order number."] },
    { title: "3-day returns", paragraphs: ["Contact us within 3 days of delivery to request a return or report an incorrect, damaged or defective item. For a change-of-mind return, the item should be unworn, unused and returned with its tags and original packaging. We will confirm eligibility and provide return instructions before you send it back.", "If your order arrived damaged or incorrect, include your order number and photos so we can help. Accepted returns and any refund or exchange will be handled under the policy confirmed for your order and applicable law. Email foreverejewellery@gmail.com to get started."] },
  ]} />;
}
