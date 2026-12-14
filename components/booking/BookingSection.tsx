import { connection } from "next/server";
import { Suspense } from "react";
import { listServices } from "@/lib/catalog";
import { BookingForm } from "./BookingForm";

async function LiveBookingForm() {
  await connection(); // services and prices come live from the dashboard
  const services = await listServices({ activeOnly: true });
  return <BookingForm services={services} />;
}

/** The booking form, loaded with the current services from the database. */
export function BookingSection() {
  return (
    <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-2xl bg-lilac-100" />}>
      <LiveBookingForm />
    </Suspense>
  );
}
