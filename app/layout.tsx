import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { FloatingActions } from "@/components/FloatingActions";
import { site } from "@/lib/site";
import "./globals.css";

// Fonts are self-hosted (app/fonts) so they always load, even offline or on slow networks.
const playfair = localFont({
  src: [
    { path: "./fonts/Playfair-Variable.woff2", weight: "400 800", style: "normal" },
    { path: "./fonts/Playfair-Italic-Variable.woff2", weight: "400 800", style: "italic" },
  ],
  variable: "--font-playfair",
  display: "swap",
});

const greatVibes = localFont({
  src: "./fonts/GreatVibes-Regular.woff2",
  variable: "--font-great-vibes",
  weight: "400",
  display: "swap",
});

const poppins = localFont({
  src: [
    { path: "./fonts/Poppins-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/Poppins-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Poppins-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Poppins-600.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: `${site.name} | Luxury Nails in Gwarinpa, Abuja`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    title: `${site.name} | Luxury Nails in Gwarinpa, Abuja`,
    description: site.description,
    images: ["/images/hero.jpg"],
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#431325",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${playfair.variable} ${greatVibes.variable} ${poppins.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <FloatingActions />
      </body>
    </html>
  );
}
