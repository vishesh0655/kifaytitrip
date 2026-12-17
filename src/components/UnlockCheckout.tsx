import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PLAN_NAMES, type Grant, type UnlockPlan, tripKey } from "@/lib/trip-unlock";
import { plannerCopy, useLanguage } from "@/lib/language";
import { createRazorpayOrder, verifyRazorpayPayment } from "@/lib/razorpay.functions";

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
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
    script.onload = () => resolve(true);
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
  const staticSite = import.meta.env.MODE === "pages";
  const [loading, setLoading] = useState(false);
  const [rzpOpen, setRzpOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
      setLoading(false);
      setRzpOpen(false);
    }
  }, [open]);

  async function startRazorpayCheckout() {
    if (!plan) return;
    setError("");
    setLoading(true);

    try {
      const purchase = {
        plan, upgrade, trip: await tripKey(input),
        ...(previous ? { starterSignature: previous.signature } : {}),
      };
      const [scriptReady, order] = await Promise.all([
        loadRazorpayScript(),
        createRazorpayOrder({ data: purchase }),
      ]);

      if (!scriptReady || !window.Razorpay) {
        setError("Could not load Razorpay Checkout. Please check your connection and try again.");
        setLoading(false);
        return;
      }

      if (!order.ok) {
        setError(order.error);
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: "Kifayati Trip",
        description: PLAN_NAMES[plan],
        order_id: order.orderId,
        method: {
          upi: true,
          card: false,
          netbanking: false,
          wallet: false,
          emi: false,
          paylater: false,
        },
        theme: { color: "#1662bd" },
        modal: {
          ondismiss: () => {
            setRzpOpen(false);
            setLoading(false);
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verification = await verifyRazorpayPayment({
              data: {
                ...purchase,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
            });

            if (!verification.ok || !verification.verified) {
              const msg = verification.ok ? "Payment verification failed." : verification.error;
              setRzpOpen(false);
              setError(msg);
              toast.error(msg);
              return;
            }

            setRzpOpen(false);
            await onVerified(verification.grant);
          } catch {
            setRzpOpen(false);
            setError("Could not verify payment. Please contact support if money was debited.");
            toast.error("Could not verify payment.");
          } finally {
            setLoading(false);
          }
        },
      });

      rzp.on("payment.failed", (res) => {
        const msg = res.error?.description || "UPI payment failed. Please try again.";
        setRzpOpen(false);
        setLoading(false);
        setError(msg);
        toast.error(msg);
      });

      // Hide Radix Dialog while Razorpay's own modal is active to avoid focus-trap conflicts.
      setRzpOpen(true);
      rzp.open();
    } catch {
      setError("Unable to start Razorpay checkout. Please try again.");
      setLoading(false);
    }
  }

  if (!plan) return null;

  return (
    <Dialog open={open && !rzpOpen} onOpenChange={(o) => { if (!o && !rzpOpen) onClose(); }}>
      <DialogContent className="unlock-zone unlock-modal max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto overflow-x-hidden rounded-2xl p-5 [&>*]:min-w-0">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{plan === "vip" ? labels.vip : labels.full}</DialogTitle>
          <DialogDescription className="unlock-muted">
            {plan === "vip" ? labels.exports : labels.details}
          </DialogDescription>
        </DialogHeader>

        <p className="unlock-amount text-center font-display text-5xl">₹{amount}</p>

        {staticSite ? <p role="status" className="unlock-panel p-4 text-sm">{labels.pending}</p> : <>
          <div className="unlock-panel grid gap-2 p-4 text-sm">
            <div className="flex items-center gap-2 font-medium">
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
              <span>Instant unlock after verified UPI payment</span>
            </div>
            <p className="unlock-muted text-xs">
              Supports UPI QR scan on desktop and direct UPI app intent on mobile.
            </p>
          </div>

          {error && <p role="alert" className="text-center text-xs text-destructive">{error}</p>}

          <Button
            type="button"
            disabled={loading}
            onClick={() => void startRazorpayCheckout()}
            className="unlock-cta h-12 text-base"
          >
            {loading ? <><Loader2 className="animate-spin" />Opening Razorpay UPI...</> : <><Smartphone />Pay ₹{amount} with UPI</>}
          </Button>
        </>}
      </DialogContent>
    </Dialog>
  );
}
