import { useRef, type ReactNode } from "react";
import { motion, useScroll, useSpring } from "motion/react";

export function RouteTimeline({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 60%"],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 140, damping: 24, restDelta: 0.001 });

  return (
    <div ref={ref} className="relative pl-5 md:pl-7">
      <div
        aria-hidden="true"
        className="absolute left-1.5 md:left-2 top-3 bottom-3 w-0.5 rounded-full bg-border"
      />
      <motion.div
        aria-hidden="true"
        style={{ scaleY, transformOrigin: "top" }}
        className="absolute left-1.5 md:left-2 top-3 bottom-3 w-0.5 rounded-full bg-primary shadow-[0_0_10px_oklch(0.8736_0.1239_122.98_/_60%)]"
      />
      <ol className="grid gap-4">{children}</ol>
    </div>
  );
}
