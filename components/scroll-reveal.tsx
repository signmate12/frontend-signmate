"use client";

import { useEffect, useRef, useState, ReactNode } from "react";

export interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  variant?: "up" | "fade" | "scale" | "left" | "right";
  delay?: number; // Delay in ms (e.g. 100, 200)
  duration?: number; // Duration in ms, default 700
  threshold?: number; // Observer threshold 0 to 1
  once?: boolean; // Reveal once or re-trigger
}

/**
 * ScrollReveal component:
 * High-performance IntersectionObserver-driven scroll reveal animation.
 * Respects 'prefers-reduced-motion' and falls back safely if JavaScript or observer is absent.
 */
export function ScrollReveal({
  children,
  className = "",
  variant = "up",
  delay = 0,
  duration = 700,
  threshold = 0.12,
  once = true,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    // Respect user's system reduced motion preference
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsRevealed(true);
      return;
    }

    const element = ref.current;
    if (!element) return;

    if (typeof IntersectionObserver === "undefined") {
      setIsRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          if (once) {
            observer.unobserve(element);
          }
        } else if (!once) {
          setIsRevealed(false);
        }
      },
      {
        threshold,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [threshold, once]);

  const variantClassMap = {
    up: "reveal-up",
    fade: "reveal-fade",
    scale: "reveal-scale",
    left: "reveal-left",
    right: "reveal-right",
  };

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionDuration: `${duration}ms`,
      }}
      className={`${variantClassMap[variant]} ${isRevealed ? "is-revealed" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
