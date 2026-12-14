/**
 * SERVICE MENU — starting content only.
 * ------------------------------------
 * Services and prices are managed in the owner dashboard (/admin → Services).
 * This list is loaded into the database the first time the site runs; after that,
 * edit services in the dashboard. Existing bookings keep the name & price they were booked at.
 */

export type ServiceLocation = "studio" | "home";

export type Service = {
  id: string;
  name: string;
  description: string;
  price: number;
  priceFrom?: boolean;
  durationMinutes: number;
  location: ServiceLocation;
  image: string;
  featured?: boolean;
  active?: boolean;
};

export const DEFAULT_SERVICES: Service[] = [
  // ——— Studio appointments ———
  {
    id: "signature-gel-manicure",
    name: "Signature Gel Manicure",
    description:
      "Meticulous cuticle care, shaping and a flawless, long-wearing gel finish in the shade of your choice.",
    price: 15000,
    durationMinutes: 60,
    location: "studio",
    image: "/images/service-gel.jpg",
    featured: true,
  },
  {
    id: "gel-x-extensions",
    name: "Gel-X Extensions",
    description:
      "Lightweight soft-gel extensions sculpted to your preferred length and shape: almond, coffin or square.",
    price: 28000,
    durationMinutes: 120,
    location: "studio",
    image: "/images/service-acrylic.jpg",
    featured: true,
  },
  {
    id: "the-french-edit",
    name: "The French Edit",
    description:
      "Our refined take on the classic French: micro, deep or colour-tipped, finished with a high-gloss seal.",
    price: 22000,
    durationMinutes: 90,
    location: "studio",
    image: "/images/service-french.jpg",
  },
  {
    id: "bespoke-nail-art",
    name: "Bespoke Nail Art Set",
    description:
      "A one-of-one design created with you: chrome, 3D detail, hand-painted art and gold accents.",
    price: 35000,
    priceFrom: true,
    durationMinutes: 150,
    location: "studio",
    image: "/images/service-art.jpg",
    featured: true,
  },
  {
    id: "luxury-spa-pedicure",
    name: "Luxury Spa Pedicure",
    description:
      "A restorative soak, exfoliation, massage and gel polish for beautifully polished, cared-for feet.",
    price: 20000,
    durationMinutes: 60,
    location: "studio",
    image: "/images/service-luxury.jpg",
  },
  {
    id: "removal-and-care",
    name: "Gentle Removal & Nail Care",
    description:
      "Safe removal of gel or extensions followed by a strengthening treatment and cuticle oil ritual.",
    price: 8000,
    durationMinutes: 60,
    location: "studio",
    image: "/images/gallery-1.jpg",
  },

  // ——— Home service (within Abuja) ———
  {
    id: "home-gel-manicure",
    name: "At-Home Gel Manicure",
    description:
      "The full Signature Gel experience in the comfort of your home. Travel within Abuja included.",
    price: 25000,
    durationMinutes: 120,
    location: "home",
    image: "/images/service-home.jpg",
  },
  {
    id: "home-extensions",
    name: "At-Home Extensions",
    description:
      "Gel-X extensions with optional art, brought to you. Ideal for busy schedules and private appointments.",
    price: 40000,
    priceFrom: true,
    durationMinutes: 180,
    location: "home",
    image: "/images/press-midnight.jpg",
  },
  {
    id: "bridal-and-events",
    name: "Bridal & Event Glam",
    description:
      "Bridal nails and group appointments for your bridal party or special occasion, on location.",
    price: 60000,
    priceFrom: true,
    durationMinutes: 180,
    location: "home",
    image: "/images/about-gold.jpg",
  },
];

/** Photos the owner can pick for services and classes in the dashboard (files in public/images). */
export const IMAGE_CHOICES = [
  "/images/service-gel.jpg",
  "/images/service-acrylic.jpg",
  "/images/service-french.jpg",
  "/images/service-art.jpg",
  "/images/service-luxury.jpg",
  "/images/service-home.jpg",
  "/images/gallery-1.jpg",
  "/images/about-gold.jpg",
  "/images/academy.jpg",
  "/images/studio.jpg",
  "/images/hero.jpg",
  "/images/burgundy-mood.jpg",
  "/images/press-blush.jpg",
  "/images/press-midnight.jpg",
  "/images/press-mocha.jpg",
  "/images/press-noir.jpg",
  "/images/press-ombre.jpg",
  "/images/press-pearl.jpg",
];
