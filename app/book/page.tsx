import type { Metadata } from "next";
import { BookingSection } from "@/components/booking/BookingSection";
import { FormShell } from "@/components/FormShell";
import { Calendar } from "@/components/icons";
import { Heading } from "@/components/sections/Content";

export const metadata: Metadata = {
  title: "Book an Appointment",
  description: "Book your nail appointment at The Joe Edit, Gwarinpa, Abuja. Choose a service, date and time online.",
};

export default function BookPage() {
  return (
    <section className="bg-gradient-to-b from-lilac-100 via-lilac-50 to-ivory px-5 py-14 sm:px-6 sm:py-20">
      <p className="eyebrow text-center">Reservations</p>
      <div className="mt-3">
        <Heading as="h1" icon={<Calendar width={30} height={30} className="text-burgundy-700" />}>
          Book an appointment
        </Heading>
      </div>
      <p className="mx-auto mt-3 max-w-md text-center text-muted">Choose a service and a time that suits you, and your appointment is reserved instantly.</p>
      <div className="mt-10">
        <FormShell
          title="How it works"
          steps={[
            "Choose your service. Studio and home appointments are both available.",
            "Pick a date and one of the open times. Booked times never show.",
            "Add your details and you'll get a booking reference straight away.",
          ]}
          note="Payment is made at your appointment. Need to reschedule? Message us at least 24 hours before."
        >
          <BookingSection />
        </FormShell>
      </div>
    </section>
  );
}
