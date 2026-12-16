import type { Product } from "@/types/database";

/**
 * Consistent product image paths inside `public/images/products/`.
 * Whole Fudgy Brownies uses the original photograph from the partner site;
 * the remaining filenames are ready for real product photos to be dropped in.
 */
export const PRODUCT_IMAGE_BY_SLUG: Record<string, string> = {
  "whole-fudgy-brownies": "/images/products/whole-fudgy-brownies.jpg",
  "fudgy-brownies-pieces": "/images/products/fudgy-brownies-pieces.jpg",
  "fudge-brownies-choco-chip": "/images/products/fudge-brownies-choco-chip.jpg",
  "fudge-brownies-oreo": "/images/products/fudge-brownies-oreo.jpg",
  "fudge-brownies-classic": "/images/products/fudge-brownies-classic.jpg",
  "cookies-choco-chip": "/images/products/cookies-choco-chip.jpg",
  "cookies-oreo-crunch": "/images/products/cookies-oreo-crunch.jpg",
};

export function resolveProductImage(
  product: Pick<Product, "slug" | "image_url">
): string | null {
  return product.image_url || PRODUCT_IMAGE_BY_SLUG[product.slug] || null;
}

export function resolveProductFallbackImage(
  product: Pick<Product, "slug" | "name">
): string | null {
  if (isWholeBrownie(product)) return "/images/products/whole-fudgy-brownies.jpg";
  if (
    product.slug.includes("brownies") ||
    product.name.toLowerCase().includes("brownies")
  ) {
    return "/images/products/fudgy-brownies-pieces.jpg";
  }
  return null;
}

export function isWholeBrownie(product: Pick<Product, "slug" | "name">): boolean {
  return (
    product.slug === "whole-fudgy-brownies" ||
    product.name.toLowerCase().includes("whole fudgy brownies")
  );
}

export function productUnitLabel(product: Pick<Product, "slug" | "name">): string {
  return isWholeBrownie(product) ? "per box" : "per pcs";
}

export function parseProductVariants(variant: string | null | undefined): string[] {
  if (!variant) return [];
  return variant
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}
