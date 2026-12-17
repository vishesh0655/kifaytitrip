import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PLAN_NAMES, resolveUnlockAmount } from "./trip-unlock";

const RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders";

const CreateOrderInput = z.object({
  plan: z.enum(["starter", "vip"]),
  upgrade: z.boolean().optional().default(false),
  destination: z.string().trim().min(1).max(100),
});

const VerifyPaymentInput = z.object({
  razorpayOrderId: z.string().trim().min(1).max(100),
  razorpayPaymentId: z.string().trim().min(1).max(100),
  razorpaySignature: z.string().trim().regex(/^[0-9a-f]{64}$/i, "Invalid payment signature"),
});

export type CreateRazorpayOrderResult =
  | {
      ok: true;
      keyId: string;
      orderId: string;
      amountPaise: number;
      amountInr: number;
      currency: "INR";
    }
  | { ok: false; error: string };

export type VerifyRazorpayPaymentResult =
  | { ok: true; verified: true; paymentId: string }
  | { ok: false; verified: false; error: string };

function getRazorpayConfig() {
  // Keep RAZORPAY_KEY_SECRET strictly server-side (never prefix with VITE_).
  const keyId = process.env["RAZORPAY_KEY_ID"]?.trim();
  const keySecret = process.env["RAZORPAY_KEY_SECRET"]?.trim();
  return { keyId, keySecret };
}

export const createRazorpayOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => CreateOrderInput.parse(input))
  .handler(async ({ data }): Promise<CreateRazorpayOrderResult> => {
    const { keyId, keySecret } = getRazorpayConfig();
    if (!keyId || !keySecret) {
      return { ok: false, error: "Razorpay is not configured on the server." };
    }

    const amountInr = resolveUnlockAmount(data.plan, data.upgrade);
    const amountPaise = amountInr * 100;
    const receipt = `kt_${Date.now()}_${randomUUID().slice(0, 6)}`;
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

    try {
      const res = await fetch(RAZORPAY_ORDERS_URL, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt,
          notes: {
            plan: PLAN_NAMES[data.plan],
            destination: data.destination.slice(0, 100),
          },
        }),
      });

      const json = (await res.json()) as {
        id?: string;
        error?: { description?: string; reason?: string };
      };

      if (!res.ok || !json.id) {
        return {
          ok: false,
          error: json.error?.description || "Could not create Razorpay order. Please try again.",
        };
      }

      return {
        ok: true,
        keyId,
        orderId: json.id,
        amountPaise,
        amountInr,
        currency: "INR",
      };
    } catch {
      return { ok: false, error: "Unable to reach Razorpay. Please try again." };
    }
  });

export const verifyRazorpayPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => VerifyPaymentInput.parse(input))
  .handler(async ({ data }): Promise<VerifyRazorpayPaymentResult> => {
    const { keySecret } = getRazorpayConfig();
    if (!keySecret) {
      return { ok: false, verified: false, error: "Razorpay is not configured on the server." };
    }

    const expected = createHmac("sha256", keySecret)
      .update(`${data.razorpayOrderId}|${data.razorpayPaymentId}`)
      .digest("hex");

    const actualBuf = Buffer.from(data.razorpaySignature.toLowerCase(), "utf8");
    const expectedBuf = Buffer.from(expected.toLowerCase(), "utf8");

    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      return { ok: false, verified: false, error: "Payment signature verification failed." };
    }

    return { ok: true, verified: true, paymentId: data.razorpayPaymentId };
  });
