import type { Metadata } from "next";
import { ExternalButton, LinkButton } from "@/components/Button";
import { FormShell } from "@/components/FormShell";
import { Calendar, Check } from "@/components/icons";
import { PageHero } from "@/components/PageHero";
import { Reveal } from "@/components/Reveal";
import { ClassBooking, ClassEnquiry, ClassGrid } from "@/components/sections/Academy";
import { Heading } from "@/components/sections/Content";
import { SectionHeading } from "@/components/SectionHeading";
import { whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Nail Academy",
  description: "The Joe Edit Academy: professional nail training classes in Abuja. See class dates and book your seat online.",
};

const perks = ["Small, hands-on classes", "Certificate on completion", "Hygiene and client care", "Book your seat online"];

export default function AcademyPage() {
  return (
    <>
      <PageHero
        eyebrow="The Joe Edit Academy"
        title="Learn the craft"
        intro="Professional nail training, taught with the same precision and care as every Joe Edit appointment."
        image="/images/academy.jpg"
      >
        <LinkButton href="#book-class" className="rounded-lg!">
          Book a seat
        </LinkButton>
        <ExternalButton href={whatsappLink("Hello The Joe Edit! I'm interested in the Nail Academy.")} variant="light" className="rounded-lg!">
          Ask on WhatsApp
        </ExternalButton>
      </PageHero>

      <section className="mx-auto max-w-3xl px-6 py-16 text-center sm:py-20">
        <Reveal>
          <h2 className="text-3xl text-ink sm:text-[2.3rem]">Small classes. Real skills.</h2>
          <p className="mt-5 leading-relaxed text-muted">
            Our classes are hands-on and intimate, so every student gets personal guidance. You&apos;ll learn the techniques, hygiene standards
            and client care that set a luxury nail technician apart, and leave with a certificate and the confidence to begin.
          </p>
          <ul className="mt-8 flex flex-wrap justify-center gap-2.5">
            {perks.map((p) => (
              <li key={p} className="chip">
                <Check width={15} height={15} className="text-burgundy-700" /> {p}
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      <section className="bg-cream px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading title="Our classes" intro="Pick a class and a date that suits you, then book your seat below." />
          <div className="mt-10">
            <ClassGrid />
          </div>
        </div>
      </section>

      <section id="book-class" className="scroll-mt-20 px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-5xl">
          <Heading icon={<Calendar width={26} height={26} className="text-burgundy-700" />}>Book a class</Heading>
          <p className="mx-auto mt-3 max-w-md text-center text-muted">Choose your class and date, add your details, and your seat is saved.</p>
          <div className="mt-10">
            <FormShell
              title="Booking a seat"
              steps={["Choose your class and one of the open dates.", "Add your details to save your seat.", "We'll confirm on WhatsApp and share payment details."]}
              note="Seats are limited so every student gets personal guidance."
            >
              <ClassBooking />
            </FormShell>
          </div>
        </div>
      </section>

      <section id="enquire" className="scroll-mt-20 border-t border-burgundy-900/8 bg-cream px-5 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-5xl">
          <Heading>Have a question?</Heading>
          <p className="mx-auto mt-3 max-w-md text-center text-muted">
            Interested in a class without dates yet, or want to know more? Send an enquiry and we&apos;ll get back to you.
          </p>
          <div className="mt-10">
            <FormShell
              title="Enquiries"
              steps={["Tell us which class interests you.", "Share your experience and any questions.", "We'll get back to you with dates and fees."]}
            >
              <ClassEnquiry />
            </FormShell>
          </div>
        </div>
      </section>
    </>
  );
}
