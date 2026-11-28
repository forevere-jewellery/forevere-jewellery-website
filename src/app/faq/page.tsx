import { ContentPage } from "@/components/content-page";

export default function FAQPage() {
  return <ContentPage title="A few helpful answers" intro="The essentials for browsing and ordering from Forevere Jewellery." sections={[
    { title: "How can I pay?", paragraphs: ["Cash on Delivery is currently available. Online payment methods will appear once the store configures a payment provider."] },
    { title: "How do I track an order?", paragraphs: ["Sign in and open My account to find your orders. You can also contact foreverejewellery@gmail.com with your order number."] },
    { title: "Can I return or exchange an item?", paragraphs: ["A final returns and exchanges policy is still to be confirmed. Please contact the store before ordering if this affects your purchase."] },
    { title: "How do I get help?", paragraphs: ["Email foreverejewellery@gmail.com and include the product name or order number so we can help faster."] },
  ]} />;
}
