"use client";

import React, { useMemo } from "react";

export interface AnimatedHeroTitleProps {
  titlePart1: string;
  titleHighlight: string;
  className?: string;
}

export function AnimatedHeroTitle({
  titlePart1,
  titleHighlight,
  className = "",
}: AnimatedHeroTitleProps) {
  // Tokenize preserving hyphenated breaks so words like "person-to-person"
  // can wrap cleanly after hyphens ("person-" / "to-" / "person")
  const tokens = useMemo(() => {
    return titlePart1?.match(/([^\s-]+-?|[^\s]+)/g) || [];
  }, [titlePart1]);

  return (
    <h1
      className={`font-extrabold tracking-tight leading-[1.12] mb-5 text-foreground ${className}`}
      key={`${titlePart1}-${titleHighlight}`}
    >
      {tokens.map((token, idx) => {
        const isHyphenated = token.endsWith("-");
        return (
          <React.Fragment key={`${token}-${idx}`}>
            <span
              className="inline-block animate-hero-word-reveal"
              style={{
                animationDelay: `${idx * 90}ms`,
              }}
            >
              {token}
            </span>
            {isHyphenated ? <wbr /> : " "}
          </React.Fragment>
        );
      })}
      <span
        className="relative inline-block animate-hero-word-reveal"
        style={{ animationDelay: `${tokens.length * 90}ms` }}
      >
        <span className="relative inline-block bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-600 dark:from-emerald-400 dark:via-emerald-200 dark:to-emerald-400 bg-clip-text text-transparent animate-shimmer">
          {titleHighlight}
        </span>
        <span
          className="absolute -bottom-1.5 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full blur-[1px] origin-left animate-hero-line-draw"
          style={{ animationDelay: `${(tokens.length + 1) * 90 + 120}ms` }}
        />
      </span>
    </h1>
  );
}
