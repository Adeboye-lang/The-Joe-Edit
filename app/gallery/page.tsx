import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { Gallery } from "@/components/sections/Content";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Recent nail sets from The Joe Edit studio in Gwarinpa, Abuja.",
};

export default function GalleryPage() {
  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title="Fresh from the studio"
        intro={`Recent sets from The Joe Edit. Follow ${site.instagram.handle} for new designs every week.`}
        image="/images/service-art.jpg"
      />
      <section className="bg-cream px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Gallery />
        </div>
      </section>
    </>
  );
}
