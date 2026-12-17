import { useEffect, useRef, type ReactNode } from "react";

export function Magnetic({
  children,
  strength = 0.25,
  className = "",
}: {
  children: ReactNode;
  strength?: number;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
    const wrap = wrapRef.current;
    const inner = innerRef.current;
    if (!ok || !wrap || !inner) return;

    function onMove(e: PointerEvent) {
      if (!wrap || !inner) return;
      const rect = wrap.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      inner.style.transition = "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)";
      inner.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }

    function onLeave() {
      if (!inner) return;
      inner.style.transition = "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)";
      inner.style.transform = "translate3d(0, 0, 0)";
    }

    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    return () => {
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [strength]);

  return (
    <div ref={wrapRef} className={`inline-block ${className}`}>
      <div ref={innerRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}
