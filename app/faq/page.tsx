import type { Metadata } from "next";
import { ExternalButton } from "@/components/Button";
import { WhatsApp } from "@/components/icons";
import { PageHero } from "@/components/PageHero";
import { Faq } from "@/components/sections/Content";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Answers to common questions about booking, home service, opening hours and the Nail Academy at The Joe Edit.",
};

export default function FaqPage() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Frequently asked questions" intro="Everything you need to know before your appointment." image="/images/service-french.jpg" />
      <section className="px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-3xl">
          <Faq />
          <div className="mt-10 text-center">
            <p className="text-muted">Still have a question?</p>
            <ExternalButton href={whatsappLink("Hello The Joe Edit! I have a question.")} className="mt-4 rounded-lg!">
              <WhatsApp width={16} height={16} /> Ask us on WhatsApp
            </ExternalButton>
          </div>
        </div>
      </section>
    </>
  );
}
