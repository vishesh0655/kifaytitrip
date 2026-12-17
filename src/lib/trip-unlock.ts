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

const key = (destination: string) => `unlocked_tier:${destination.trim().toLowerCase()}`;

export function readUnlock(destination: string): UnlockPlan | null {
  try {
    const v = localStorage.getItem(key(destination));
    return v === "starter" || v === "vip" ? v : null;
  } catch {
    return null;
  }
}

export function saveUnlock(destination: string, plan: UnlockPlan): void {
  try {
    localStorage.setItem(key(destination), plan);
  } catch {
    // storage disabled — unlock lasts for this visit only
  }
}
