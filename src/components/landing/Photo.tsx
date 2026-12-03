import type { LandingImage } from "@/lib/landing-images";

/** A landing-page photo: square-ish corners, a hairline border, no shadow or
 *  filter (docs/15). The slate background shows if the image fails to load. */
export function Photo({
  image,
  className = "",
  aspect = "aspect-[4/3]",
  priority = false,
}: {
  image: LandingImage;
  className?: string;
  aspect?: string;
  priority?: boolean;
}) {
  return (
    <figure
      className={`relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 ${aspect} ${className}`}
    >
      {/* Plain img on purpose: the static preview build has no image
          optimizer, and the files in public/images are already compressed. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.src}
        alt={image.alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </figure>
  );
}
