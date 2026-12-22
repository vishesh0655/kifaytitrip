import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PLAN_NAMES, type Grant, type UnlockPlan, tripKey } from "@/lib/trip-unlock";
import { plannerCopy, useLanguage } from "@/lib/language";
import { z } from "zod";

const api = import.meta.env.MODE === "pages" || import.meta.env["VITE_USE_HOSTED_CHECKOUT"] === "true"
  ? "https://oqpwchnxndvyqiksweip.supabase.co/functions/v1/razorpay"
  : "/api";

async function post(action: "checkout-config" | "create-order" | "verify-payment", data: unknown) {
  const response = await fetch(api + "/" + action, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data), signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(action);
  return response.json();
}

const configSchema = z.object({
  ok: z.literal(true), key_id: z.string().regex(/^rzp_(test|live)_[A-Za-z0-9]+$/),
});
const orderSchema = configSchema.extend({
  order_id: z.string().regex(/^order_[A-Za-z0-9]+$/), order_proof: z.string().regex(/^[a-f0-9]{64}$/),
  amount: z.number().int().min(100), currency: z.literal("INR"),
});
const verifiedSchema = z.object({
  ok: z.literal(true), verified: z.literal(true),
  grant: z.object({ tier: z.enum(["starter", "vip"]), trip: z.string(), signature: z.string() }),
});

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type Confirmation = RazorpaySuccessResponse & {
  trip: string;
  plan: UnlockPlan;
  upgrade: boolean;
  amount: number;
  currency: string;
  order_proof: string;
  starterSignature?: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (res: { error?: { description?: string } }) => void) => void;
};

type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => {
      if (!window.Razorpay) razorpayScriptPromise = null;
      resolve(Boolean(window.Razorpay));
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

type UnlockCheckoutProps = {
  open: boolean;
  plan: UnlockPlan | null;
  amount: number;
  input: Parameters<typeof tripKey>[0];
  previous: Grant | null;
  upgrade?: boolean;
  onClose: () => void;
  onVerified: (grant: Grant) => Promise<void>;
};

export function UnlockCheckout({ open, plan, amount, input, previous, upgrade = false, onClose, onVerified }: UnlockCheckoutProps) {
  const { language } = useLanguage();
  const labels = plannerCopy[language];
  const copy = labels.checkout;
  const [publicKey, setPublicKey] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [loading, setLoading] = useState(false);
  const [rzpOpen, setRzpOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setPublicKey("");
    setError("");
    setLoading(false);
    setRzpOpen(false);
    // The server chooses the mode. Never show a test notice for a live order.
    void post("checkout-config", {}).then(value => {
      const { key_id } = configSchema.parse(value);
      const localKey = api === "/api" && import.meta.env["VITE_RAZORPAY_KEY_ID"];
      if (localKey && localKey !== key_id) throw new Error("Checkout configuration");
      if (active) setPublicKey(key_id);
    }).catch(() => { if (active) setError(copy.unavailable); });
    return () => { active = false; };
  }, [open, copy.unavailable]);

  async function confirmPayment(receipt: Confirmation) {
    setLoading(true);
    setError("");
    try {
      if (receipt.trip !== await tripKey(input) || receipt.plan !== plan || receipt.upgrade !== upgrade)
        throw new Error("Purchase mismatch");
      const { grant } = verifiedSchema.parse(await post("verify-payment", receipt));
      if (grant.trip !== receipt.trip || grant.tier !== plan) throw new Error("Grant mismatch");
      await onVerified(grant);
      setConfirmation(null);
    } catch {
      setError(copy.verify);
      toast.error(copy.verify);
    } finally {
      setRzpOpen(false);
      setLoading(false);
    }
  }

  async function startRazorpayCheckout() {
    if (!plan || loading) return;
    if (confirmation?.plan === plan && confirmation.upgrade === upgrade) return confirmPayment(confirmation);
    if (!publicKey) return;
    setError("");
    setLoading(true);

    try {
      const purchase = {
        plan, upgrade, trip: await tripKey(input), amount: amount * 100, currency: "INR",
        ...(previous ? { starterSignature: previous.signature } : {}),
      };
      const [scriptReady, order] = await Promise.all([
        loadRazorpayScript(),
        post("create-order", purchase).then(value => orderSchema.parse(value)),
      ]);

      if (!scriptReady || !window.Razorpay || order.amount !== purchase.amount ||
          order.key_id !== publicKey) throw new Error("Invalid checkout");

      let finished = false;
      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "Kifayati Trip",
        description: (order.key_id.startsWith("rzp_test_") ? copy.test + " · " : "") + PLAN_NAMES[plan],
        order_id: order.order_id,
        retry: { enabled: false },
        theme: { color: "#1662bd" },
        modal: {
          ondismiss: () => {
            if (finished) return;
            finished = true;
            setError(copy.cancel);
            setRzpOpen(false);
            setLoading(false);
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          if (finished) return;
          finished = true;
          if (response?.razorpay_order_id !== order.order_id) {
            setError(copy.verify);
            setRzpOpen(false);
            setLoading(false);
            return;
          }
          const receipt = {
            ...purchase, order_proof: order.order_proof, razorpay_order_id: order.order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          };
          setConfirmation(receipt);
          setRzpOpen(false);
          await confirmPayment(receipt);
        },
      });

      rzp.on("payment.failed", () => {
        if (finished) return;
        finished = true;
        const msg = copy.failed;
        setRzpOpen(false);
        setLoading(false);
        setError(msg);
        toast.error(msg);
      });

      // Hide Radix Dialog while Razorpay's own modal is active to avoid focus-trap conflicts.
      setRzpOpen(true);
      rzp.open();
    } catch {
      setRzpOpen(false);
      setError(copy.start);
      setLoading(false);
    }
  }

  if (!plan) return null;
  const retry = confirmation?.plan === plan && confirmation.upgrade === upgrade;

  return (
    <Dialog open={open && !rzpOpen} onOpenChange={(o) => { if (!o && !rzpOpen && !loading) onClose(); }}>
      <DialogContent className="unlock-zone unlock-modal max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto overflow-x-hidden rounded-2xl p-5 [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{plan === "vip" ? labels.vip : labels.full}</DialogTitle>
          <DialogDescription className="unlock-muted">
            {plan === "vip" ? labels.exports : labels.details}
          </DialogDescription>
        </DialogHeader>

        <p className="unlock-amount text-center font-display text-5xl">₹{amount}</p>

        <div className="unlock-panel grid gap-2 p-4 text-sm">
          <div className="flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            <span>{copy.info}</span>
          </div>
          {publicKey.startsWith("rzp_test_") && <p className="text-amber-200">{copy.test}</p>}
        </div>

        {error && <p role="alert" className="text-center text-xs text-destructive">{error}</p>}

        <Button
          type="button"
          disabled={loading || (!publicKey && !retry)}
          onClick={() => void startRazorpayCheckout()}
          className="unlock-cta h-12 text-base"
        >
          {loading ? <><Loader2 className="animate-spin" />{retry ? copy.checking : copy.opening}</>
            : retry ? <><ShieldCheck />{copy.recheck}</>
            : <><Smartphone />{copy.pay.replace("{amount}", String(amount))}</>}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
