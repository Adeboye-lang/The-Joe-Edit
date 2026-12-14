/**
 * Brand & contact details — edit here and it updates everywhere on the site.
 */
export const site = {
  name: "The Joe Edit",
  tagline: "Luxury nails, thoughtfully edited.",
  description:
    "The Joe Edit is a luxury nail studio in Gwarinpa, Abuja, offering bespoke gel, extensions, nail art and home appointments, crafted with quiet precision.",
  location: {
    area: "Gwarinpa",
    city: "Abuja",
    country: "Nigeria",
    street: "3rd Avenue",
    addressLine: "3rd Avenue, Gwarinpa, Abuja",
    // Google Maps search used for the embedded map + "Get directions" link.
    // For a precise pin, replace with coordinates, e.g. "9.1099,7.4042".
    mapQuery: "3rd Avenue, Gwarinpa, Abuja, Nigeria",
  },
  instagram: {
    handle: "@thejoeedit.ng",
    url: "https://www.instagram.com/thejoeedit.ng/",
  },
  email: "joanmugu10@gmail.com",
  phone: {
    display: "0906 150 2754",
    tel: "+2349061502754",
  },
  // WhatsApp number in international format, digits only.
  whatsappNumber: "2349061502754",
  timezone: "Africa/Lagos",
  currency: "NGN",
} as const;

export function whatsappLink(message?: string) {
  const base = `https://wa.me/${site.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function mapsEmbedUrl() {
  return `https://www.google.com/maps?q=${encodeURIComponent(site.location.mapQuery)}&output=embed`;
}

export function mapsDirectionsUrl() {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.location.mapQuery)}`;
}

/**
 * MEET THE FOUNDER (homepage). Add her name and swap the photo for a real portrait
 * (put it in public/images and update `photo`). Leave `name` empty to hide it.
 */
export const founder = {
  name: "Joan Kasham Mugu",
  role: "Founder and Head Nail Artist · The Joe Edit",
  photo: "/images/IMG_4808.png",
  quote: "A beautiful set is a quiet way of telling the world you take care of yourself. Luxury, made personal.",
  story: [
    "The Joe Edit was built on one belief: every client deserves to feel seen, cared for and a little bit spoiled. When you sit in my chair, you trust me with your hands, your time and your confidence, and I never take that lightly.",
    "Every set I create is designed around you, your style, your comfort and the way you want to feel when you walk out. That is what luxury means to me, and it's what you can expect every single time.",
  ],
  highlights: ["Studio & home appointments", "Sterilised tools, every client", "Bespoke nail art", "Nail Academy educator"],
};

/** Main menu. Each item is its own page. */
export const navLinks = [
  { href: "/services", label: "Services" },
  { href: "/academy", label: "Academy" },
  { href: "/gallery", label: "Gallery" },
  { href: "/book", label: "Book" },
  { href: "/contact", label: "Contact" },
] as const;

/** Footer links: the main menu plus About and FAQ. */
export const footerLinks = [
  { href: "/services", label: "Services" },
  { href: "/academy", label: "Academy" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/book", label: "Book" },
  { href: "/contact", label: "Contact" },
] as const;

/** Where every "Book now" button points. */
export const bookHref = "/book";
export const bookServiceHref = (serviceId: string) => `/book?service=${serviceId}`;
