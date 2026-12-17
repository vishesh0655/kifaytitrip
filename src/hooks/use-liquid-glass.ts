/**
 * React hook wrapping the Liquid Glass refraction engine.
 *
 * Usage:
 *   const ref = useRef<HTMLDivElement>(null);
 *   useLiquidGlass(ref, { borderRadius: 24 });
 *   return <div ref={ref} className="liquid-glass">…</div>;
 *
 * On non-Chromium browsers it falls back to backdrop-filter: blur() with no
 * errors or layout shifts.
 */
import { useEffect, useRef } from "react";
import { createLiquidGlass, type LiquidGlassOptions } from "@/lib/liquid-glass";

export function useLiquidGlass<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  options: LiquidGlassOptions = {},
) {
  // Serialise options so the effect only re-runs when values actually change
  const optsKey = JSON.stringify(options);
  const instanceRef = useRef<ReturnType<typeof createLiquidGlass> | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Skip during SSR / no document
    if (typeof document === "undefined") return;

    // Skip when user prefers reduced transparency
    if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

    const instance = createLiquidGlass(el, options);
    instanceRef.current = instance;

    return () => {
      instance.destroy();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optsKey]);

  return instanceRef;
}
