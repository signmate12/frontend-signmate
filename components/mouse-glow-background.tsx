"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";

export function MouseGlowBackground() {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Position references for smooth interpolation
  const mousePos = useRef({ x: 0, y: 0 });
  const currentPos = useRef({ x: 0, y: 0 });
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    // Initial center position
    if (typeof window !== "undefined") {
      mousePos.current = {
        x: window.innerWidth / 2,
        y: window.innerHeight / 3,
      };
      currentPos.current = { ...mousePos.current };
    }

    const handlePointerMove = (e: PointerEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (!isVisible) setIsVisible(true);
    };

    const handlePointerLeave = () => {
      setIsVisible(false);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.body.addEventListener("pointerleave", handlePointerLeave);

    // Smooth animation loop using lerp (Linear Interpolation)
    const animate = () => {
      const ease = 0.09; // Smooth springiness factor
      currentPos.current.x += (mousePos.current.x - currentPos.current.x) * ease;
      currentPos.current.y += (mousePos.current.y - currentPos.current.y) * ease;

      if (containerRef.current) {
        containerRef.current.style.setProperty(
          "--mouse-x",
          `${currentPos.current.x.toFixed(1)}px`
        );
        containerRef.current.style.setProperty(
          "--mouse-y",
          `${currentPos.current.y.toFixed(1)}px`
        );
      }

      rafId.current = requestAnimationFrame(animate);
    };

    rafId.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.body.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, [isVisible]);

  const isDark = theme === "dark";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-opacity duration-700"
      style={{
        opacity: isVisible ? 1 : 0.4,
        "--mouse-x": "50vw",
        "--mouse-y": "35vh",
      } as React.CSSProperties}
    >
      {/* Dynamic Cursor Spotlight Radial Glow */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: isDark
            ? `radial-gradient(650px circle at var(--mouse-x) var(--mouse-y), rgba(185, 243, 107, 0.13), transparent 75%)`
            : `radial-gradient(650px circle at var(--mouse-x) var(--mouse-y), rgba(21, 128, 61, 0.08), transparent 75%)`,
        }}
      />

      {/* Tighter intense core spotlight */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: isDark
            ? `radial-gradient(280px circle at var(--mouse-x) var(--mouse-y), rgba(185, 243, 107, 0.16), transparent 80%)`
            : `radial-gradient(280px circle at var(--mouse-x) var(--mouse-y), rgba(21, 128, 61, 0.10), transparent 80%)`,
        }}
      />

      {/* Interactive Dot Grid that reveals under the cursor */}
      <div
        className="absolute inset-0 opacity-[0.25] dark:opacity-[0.4]"
        style={{
          backgroundImage: isDark
            ? `radial-gradient(rgba(185, 243, 107, 0.6) 1px, transparent 1px)`
            : `radial-gradient(rgba(21, 128, 61, 0.5) 1px, transparent 1px)`,
          backgroundSize: "28px 28px",
          WebkitMaskImage: `radial-gradient(450px circle at var(--mouse-x) var(--mouse-y), black 20%, transparent 80%)`,
          maskImage: `radial-gradient(450px circle at var(--mouse-x) var(--mouse-y), black 20%, transparent 80%)`,
        }}
      />
    </div>
  );
}
