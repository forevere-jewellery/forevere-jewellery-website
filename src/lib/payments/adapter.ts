import "server-only";

export async function processMockPayment() {
  if (process.env.PAYMENT_PROVIDER !== "mock") throw new Error("Payment provider is not configured.");
  await new Promise((resolve) => setTimeout(resolve, 650));
  return { status: "paid" as const };
}
