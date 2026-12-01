// Photos used on the landing page (added 2026-12-01). Every photo is free for
// commercial use under the Unsplash License or the Pexels License, neither of
// which requires credit, but we keep the source and photographer here (and in
// docs/20-image-credits.md) so the licence trail stays on file.
//
// They load from the Pexels CDN for now. To swap one (for example for a
// Gemini-generated image), drop the file in public/images/ and change `src`
// to "/images/<file>". Prompts for that live in docs/20.

export type LandingImage = {
  src: string;
  alt: string;
  credit: string;
  source: string;
  license: "Pexels License" | "Unsplash License" | "Generated (Gemini)";
};

const pexels = (id: number, w = 1600) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export const LANDING_IMAGES = {
  // Slogan scene: the call nobody picked up.
  quietDesk: {
    src: pexels(10347148),
    alt: "A desk phone sitting on a tidy office desk with nobody at it",
    credit: "Ron Lach",
    source: "https://www.pexels.com/photo/telephone-and-document-organizer-laying-on-office-desk-10347148/",
    license: "Pexels License",
  },
  // "Call your own front desk at 12:40": the desk is already busy.
  busyDesk: {
    src: pexels(7820316),
    alt: "A front desk worker on the phone while holding paperwork",
    credit: "Mikhail Nilov",
    source: "https://www.pexels.com/photo/a-woman-talking-on-the-phone-7820316/",
    license: "Pexels License",
  },
  // How it works: the caller answers by text.
  textReply: {
    src: pexels(6669813),
    alt: "Close-up of thumbs typing a reply on a smartphone",
    credit: "RDNE Stock project",
    source: "https://www.pexels.com/photo/man-s-thumbs-typing-on-a-smartphone-6669813/",
    license: "Pexels License",
  },
  // Why choose: a small business owner handling the phone and notes.
  ownerOnPhone: {
    src: pexels(5414046),
    alt: "A small business owner on the phone, writing notes at her counter",
    credit: "Amina Filkins",
    source: "https://www.pexels.com/photo/female-florist-talking-on-phone-and-writing-notes-in-shop-5414046/",
    license: "Pexels License",
  },
  // Closing: a calm, bright waiting area.
  calmWaiting: {
    src: pexels(34002026),
    alt: "A bright, empty waiting room with chairs and natural light",
    credit: "Alejandro Robles Duque",
    source: "https://www.pexels.com/photo/modern-waiting-room-with-natural-light-34002026/",
    license: "Pexels License",
  },
} satisfies Record<string, LandingImage>;
