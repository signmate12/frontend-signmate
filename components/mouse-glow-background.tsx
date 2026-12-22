"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";

function shouldDisableMouseGlow(): boolean {
  if (typeof window === "undefined") return true;
  const reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) return true;

  const hasCoarsePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  const hasFinePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: fine)").matches;
  const isTouchOnly =
    hasCoarsePointer ||
    ((navigator.maxTouchPoints > 0 || "ontouchstart" in window) && !hasFinePointer);
  return isTouchOnly;
}

export function MouseGlowBackground() {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isDisabled, setIsDisabled] = useState(true);

  // Position references for smooth interpolation
  const mousePos = useRef({ x: 0, y: 0 });
  const currentPos = useRef({ x: 0, y: 0 });
  const rafId = useRef<number | null>(null);

  useEffect(() => {
    const updateDisabled = () => {
      setIsDisabled(shouldDisableMouseGlow());
    };
    updateDisabled();

    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(pointer: coarse)");
    motionQuery.addEventListener?.("change", updateDisabled);
    pointerQuery.addEventListener?.("change", updateDisabled);
    return () => {
      motionQuery.removeEventListener?.("change", updateDisabled);
      pointerQuery.removeEventListener?.("change", updateDisabled);
    };
  }, []);

  useEffect(() => {
    if (isDisabled || typeof window === "undefined") {
      return;
    }

    mousePos.current = {
      x: window.innerWidth / 2,
      y: window.innerHeight / 3,
    };
    currentPos.current = { ...mousePos.current };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mousePos.current = { x: e.clientX, y: e.clientY };
      setIsVisible(true);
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
  }, [isDisabled]);

  if (isDisabled) return null;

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
            ? `radial-gradient(750px circle at var(--mouse-x) var(--mouse-y), rgba(16, 185, 129, 0.05), transparent 70%)`
            : `radial-gradient(750px circle at var(--mouse-x) var(--mouse-y), rgba(5, 150, 105, 0.04), transparent 70%)`,
        }}
      />

      {/* Tighter core spotlight */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: isDark
            ? `radial-gradient(350px circle at var(--mouse-x) var(--mouse-y), rgba(16, 185, 129, 0.08), transparent 75%)`
            : `radial-gradient(350px circle at var(--mouse-x) var(--mouse-y), rgba(5, 150, 105, 0.05), transparent 75%)`,
        }}
      />
    </div>
  );
}
