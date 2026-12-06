import { Fragment } from "react";
import { BRAND } from "@/lib/constants";

// The one accent word on the marketing pages (owner decision, 2026-12-04):
// the name "Catchline" is set in logo teal wherever it appears in copy, and
// nothing else is coloured for emphasis. Colour only, never bold or italic.
// The header and footer wordmarks next to the logo stay ink, as part of the
// logo lockup.
export function Brand({ onDark = false }: { onDark?: boolean }) {
  return <span className={onDark ? "text-brand-300" : "text-brand-600"}>{BRAND.name}</span>;
}

/** Renders a copy string with every "Catchline" accented. */
export function accentBrand(text: string, onDark = false): React.ReactNode {
  const parts = text.split(new RegExp(`(${BRAND.name})`));
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    part === BRAND.name ? (
      <Brand key={i} onDark={onDark} />
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
