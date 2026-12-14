import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { Founder, Welcome } from "@/components/sections/Content";

export const metadata: Metadata = {
  title: "About",
  description: "Meet the founder of The Joe Edit, a luxury nail studio on 3rd Avenue, Gwarinpa, Abuja.",
};

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="About us" title="The Joe Edit story" intro="Beauty is in the details, and your satisfaction is our standard." image="/images/about-gold.jpg" />
      <section className="px-6 py-16 sm:py-20">
        <Founder />
      </section>
      <section className="border-t border-burgundy-900/8 bg-cream">
        <div className="mx-auto max-w-3xl px-6 py-16 sm:py-20">
          <Welcome />
        </div>
      </section>
    </>
  );
}
