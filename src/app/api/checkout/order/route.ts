import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";
import { processMockPayment } from "@/lib/payments/adapter";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ message: "Request could not be completed." }, { status: 403 });
  const parsed = z.object({ addressId: z.string().uuid(), idempotencyKey: z.string().uuid(), couponCode: z.string().trim().max(40).nullable().optional(), paymentMethod: z.string().trim().min(2).max(60) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check your delivery and payment details." }, { status: 400 });
  const supabase = await createClient(); if (!supabase) return NextResponse.json({ message: "Checkout is not configured yet." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ message: "Sign in to place your order." }, { status: 401 });
  if (!await consumeRateLimit(request, "checkout", user.id, 5, 60, 60)) return NextResponse.json({ message: "Please wait a moment before placing another order." }, { status: 429 });
  const isCod = parsed.data.paymentMethod === "Cash on Delivery";
  const mockPaymentsEnabled = process.env.NODE_ENV !== "production" && process.env.PAYMENT_PROVIDER === "mock";
  if (!isCod && !mockPaymentsEnabled) return NextResponse.json({ message: "Online payment is not available yet. Choose Cash on Delivery or try again later." }, { status: 503 });
  const { data, error } = await supabase.rpc("create_order", {
    p_address_id: parsed.data.addressId,
    p_idempotency_key: parsed.data.idempotencyKey,
    p_coupon_code: parsed.data.couponCode ? parsed.data.couponCode.toUpperCase() : null,
    p_payment_method: parsed.data.paymentMethod,
  });
  if (error || !data) return NextResponse.json({ message: "Your order could not be placed. Check stock, delivery details and coupon, then try again." }, { status: 400 });
  const order = Array.isArray(data) ? data[0] : data;
  if (!order?.order_number) return NextResponse.json({ message: "Your order could not be confirmed. Please contact support before retrying." }, { status: 503 });
  if (!isCod) {
    try {
      await processMockPayment();
      const { data: paid, error: paymentError } = await supabase.rpc("complete_mock_payment", { p_order_id: order.order_id });
      if (paymentError || !paid) return NextResponse.json({ orderNumber: order.order_number, paymentPending: true });
    } catch {
      return NextResponse.json({ orderNumber: order.order_number, paymentPending: true });
    }
  }
  return NextResponse.json({ orderNumber: order.order_number, orderId: order.order_id });
}
