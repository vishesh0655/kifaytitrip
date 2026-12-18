// Trip unlock plans + Razorpay pricing helpers.
export type UnlockPlan = "starter" | "vip";
export const UNLOCK_PRICES: Record<UnlockPlan, number> = { starter: 49, vip: 99 };
export const PDF_UPGRADE_PRICE = UNLOCK_PRICES.vip - UNLOCK_PRICES.starter;
export const PLAN_NAMES: Record<UnlockPlan, string> = {
  starter: "Starter — Full Web View",
  vip: "VIP — Web View + PDF Guide",
};

export function resolveUnlockAmount(plan: UnlockPlan, upgrade = false): number {
  return upgrade && plan === "vip" ? PDF_UPGRADE_PRICE : UNLOCK_PRICES[plan];
}

export { tripKey, grantMessage, type Grant } from "../../supabase/functions/_shared/access.ts";
