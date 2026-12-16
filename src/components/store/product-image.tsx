"use client";

import * as React from "react";
import { CakeSlice, Cookie } from "lucide-react";

interface ProductImageProps {
  src: string | null;
  fallbackSrc?: string | null;
  alt: string;
  isCookies?: boolean;
  fallbackLabel?: string;
  className?: string;
  variant?: "card" | "detail" | "hero";
}

/**
 * Renders a product photograph when available and falls back to the
 * partner/icon visual if the file has not been added yet.
 */
export function ProductImage({
  src,
  fallbackSrc = null,
  alt,
  isCookies = false,
  fallbackLabel,
  className = "h-full w-full rounded-2xl object-cover",
  variant = "card",
}: ProductImageProps) {
  const [stage, setStage] = React.useState<"primary" | "fallback" | "icon">(
    src ? "primary" : fallbackSrc ? "fallback" : "icon"
  );

  React.useEffect(() => {
    setStage(src ? "primary" : fallbackSrc ? "fallback" : "icon");
  }, [src, fallbackSrc]);

  const activeSrc =
    stage === "primary" ? src : stage === "fallback" ? fallbackSrc : null;

  if (activeSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={activeSrc}
        alt={alt}
        className={className}
        onError={() => {
          if (stage === "primary" && fallbackSrc && fallbackSrc !== src) {
            setStage("fallback");
          } else {
            setStage("icon");
          }
        }}
      />
    );
  }

  if (variant === "hero") {
    return (
      <>
        <div className="relative z-10 mb-3 flex h-20 w-20 items-center justify-center rounded-2xl border border-white/20 bg-white/10 shadow-lg backdrop-blur">
          <CakeSlice className="h-10 w-10 text-caramel" />
        </div>
        <p className="relative z-10 font-display text-2xl font-bold tracking-wide">
          Nomibites
        </p>
        <p className="relative z-10 mt-1 text-xs text-cream/80">
          Fudgy Brownies • Homemade Cookies
        </p>
        <div className="relative z-10 mt-4 rounded-full border border-caramel/60 bg-caramel/30 px-3.5 py-1 text-[11px] font-semibold text-amber-100">
          Shiny crust • Deep chocolate
        </div>
      </>
    );
  }

  if (variant === "detail") {
    return (
      <>
        <div className="flex h-28 w-28 items-center justify-center rounded-3xl bg-white shadow-md border border-caramel/20 text-chocolate mb-4">
          {isCookies ? (
            <Cookie className="h-16 w-16 text-caramel" />
          ) : (
            <CakeSlice className="h-16 w-16 text-caramel" />
          )}
        </div>
        <span className="rounded-full bg-caramel/10 border border-caramel/30 px-3.5 py-1 text-xs font-semibold text-chocolate">
          {fallbackLabel || "Menu"}
        </span>
        <p className="mt-2 text-xs text-mutedbrown">
          Dibuat homemade oleh Nomibites
        </p>
      </>
    );
  }

  return (
    <div className="text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-chocolate text-caramel shadow-md">
        {isCookies ? <Cookie className="h-10 w-10" /> : <CakeSlice className="h-10 w-10" />}
      </div>
      <span className="mt-3 inline-block rounded-full border border-caramel/30 bg-caramel/15 px-3 py-0.5 text-xs font-bold text-chocolate">
        {fallbackLabel || "Homemade specialty"}
      </span>
    </div>
  );
}
