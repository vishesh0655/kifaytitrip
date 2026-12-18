import { useEffect, useRef } from "react";
import photo from "@/assets/india-backwaters.jpg";

// Shoreline and hull traced in the photograph's 640 × 341 reference frame.
const water = "M0 177 L148 178 L206 184 L303 187 L304 206 " +
  "Q423 230 562 232 Q590 222 599 199 L640 200 V341 H0 Z";

export function BackwaterPhoto({ active = true }: { active?: boolean }) {
  const image = useRef<HTMLImageElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = overlay.current;
    const still = image.current;
    if (!active || !canvas || !still) return;
    // Maintain the same crop while reducing the number of pixels painted per frame.
    const mobile = window.matchMedia("(max-width: 767px)");
    const resize = () => {
      canvas.width = mobile.matches ? 960 : 1920;
      canvas.height = mobile.matches ? 512 : 1024;
    };
    resize();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mask = new Path2D(water);
    let visible = false;
    let frame = 0;
    let previous = -Infinity;

    function paint(now: number) {
      frame = requestAnimationFrame(paint);
      if (now - previous < 1000 / (mobile.matches ? 16 : 24)) return;
      previous = now;
      const time = now / 1000;
      ctx!.save();
      ctx!.scale(canvas!.width / 640, canvas!.height / 341);
      ctx!.clip(mask);
      // Sample neighbouring reflection lines. Waves broaden toward the viewer.
      for (let y = 175; y < 341; y += 1) {
        const depth = (y - 175) / 166;
        const swell = Math.sin(y * .19 - time * 1.7);
        const ripple = Math.sin(y * .46 + time * 2.1);
        const dx = depth * (3.7 * swell + 1.2 * ripple);
        const dy = depth * (1.4 * swell + .45 * ripple);
        const sy = Math.min(340, Math.max(0, y + dy)) * still!.naturalHeight / 341;
        ctx!.drawImage(still!, 0, sy, still!.naturalWidth, still!.naturalHeight / 341,
          dx - 5, y, 650, 1);
      }
      ctx!.restore();
    }

    function update() {
      cancelAnimationFrame(frame);
      if (motion.matches) ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      else if (visible && !document.hidden && still!.complete && still!.naturalWidth)
        frame = requestAnimationFrame(paint);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      update();
    });
    observer.observe(canvas);
    still.addEventListener("load", update);
    mobile.addEventListener("change", resize);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      still.removeEventListener("load", update);
      mobile.removeEventListener("change", resize);
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [active]);

  return <>
    <img ref={image} src={photo} width={1920} height={1024} className="hero-photo" fetchPriority="high"
      alt="Traditional houseboat on Kerala's palm-lined Alleppey backwaters at sunset" />
    <canvas ref={overlay} width={1920} height={1024} className="hero-photo pointer-events-none" aria-hidden="true" />
  </>;
}
