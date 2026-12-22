"use client";

import React, { useRef } from "react";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  spotlightColor?: string;
  borderGlowColor?: string;
  children: React.ReactNode;
}

export default function SpotlightCard({
  spotlightColor = "rgba(0, 229, 255, 0.14)",
  borderGlowColor = "rgba(255, 255, 255, 0.16)",
  className = "",
  style,
  children,
  ...props
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
    el.style.setProperty("--spot-opacity", "1");
    props.onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (el) {
      el.style.setProperty("--spot-opacity", "0");
    }
    props.onMouseLeave?.(e);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
      style={
        {
          "--mx": "50%",
          "--my": "50%",
          "--spot-opacity": "0",
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {/* Dynamic Cursor-Following Radial Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: "var(--spot-opacity)",
          background: `radial-gradient(420px circle at var(--mx) var(--my), ${spotlightColor}, transparent 68%)`,
        }}
      />
      {/* Subtle Cursor Border Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        style={{
          opacity: "var(--spot-opacity)",
          boxShadow: `inset 0 0 0 1px ${borderGlowColor}`,
        }}
      />
      {children}
    </div>
  );
}
