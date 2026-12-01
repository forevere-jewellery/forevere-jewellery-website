import { ContentPage } from "@/components/content-page";

export default function FAQPage() {
  return <ContentPage title="A few helpful answers" intro="The essentials for browsing and ordering from Forevere Jewellery." sections={[
    { title: "How can I pay?", paragraphs: ["Cash on Delivery is currently available. Online payment methods will appear once the store configures a payment provider."] },
    { title: "How do I track an order?", paragraphs: ["Sign in and open My account to find your orders. You can also contact foreverejewellery@gmail.com with your order number."] },
    { title: "How much is shipping?", paragraphs: ["Shipping is ₹100 when your merchandise subtotal is below ₹499 and free at ₹499 or more. Delivery dates are not currently shown at checkout; email foreverejewellery@gmail.com with your pincode to ask for an estimate before ordering."] },
    { title: "Can I return or exchange an item?", paragraphs: ["Contact us within 3 days of delivery to request a return or report an incorrect, damaged or defective item. Change-of-mind returns must be unworn and unused, with tags and original packaging, and customers pay the return courier charges. Email foreverejewellery@gmail.com with your order number; we will confirm eligibility and send return instructions."] },
    { title: "How do I get help?", paragraphs: ["Email foreverejewellery@gmail.com and include the product name or order number so we can help faster."] },
  ]} />;
}
