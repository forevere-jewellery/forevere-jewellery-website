import "server-only";

export async function processMockPayment() {
  if (process.env.NODE_ENV === "production" || process.env.PAYMENT_PROVIDER !== "mock") throw new Error("Mock payments are not available in production.");
  await new Promise((resolve) => setTimeout(resolve, 650));
  return { status: "paid" as const };
}
