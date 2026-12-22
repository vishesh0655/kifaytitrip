import { checkout } from "../../../src/lib/razorpay.functions.ts";
import { checkoutSettings } from "../_shared/checkout-settings.ts";

Deno.serve(request => checkout(request, checkoutSettings(name => Deno.env.get(name))));
