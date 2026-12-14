# The Joe Edit — Website

Luxury nail studio website for The Joe Edit (Gwarinpa, Abuja): services and prices, online booking with live availability, Nail Academy enquiries, contact details, and an owner dashboard.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4 and Prisma 7 (PostgreSQL).

## Run it

```bash
npm install                  # also generates the Prisma client
cp .env.example .env.local   # then set ADMIN_PASSWORD, ADMIN_SESSION_SECRET, DATABASE_URL
npx prisma migrate deploy    # apply PostgreSQL migrations
npm run dev                  # http://localhost:3000
```

For Vercel: set `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `NEXT_PUBLIC_SITE_URL` in Project Settings → Environment Variables. Vercel automatically runs `npm run vercel-build` (`prisma generate && prisma migrate deploy && next build`).

## Owner dashboard: `/admin`

Sign in with `ADMIN_PASSWORD` from `.env.local`.

- **Bookings**: upcoming, past and cancelled appointments with client phone, WhatsApp, email and notes. You can mark a booking completed, cancel it (this frees the slot on the website straight away), restore it, or delete it.
- **Availability**: weekly opening hours, how often start times are offered, a break after each client, minimum notice and how far ahead clients can book. Use the calendar to close a whole day or block single times, for example for bookings taken on WhatsApp. Click **Save changes** and the website updates immediately.
- **Enquiries**: Nail Academy enrolment enquiries. You can set each one to new, contacted or enrolled.

## Editing content

| What | File |
| --- | --- |
| Services, prices, durations, featured services | `lib/services.ts` |
| Academy programmes | `lib/academy.ts` |
| Phone, WhatsApp, email, Instagram, map location | `lib/site.ts` |
| Photos | `public/images/` (replace a file and keep its name) |

The current photos are royalty-free stock images from Pexels, used as placeholders. Swap in your own work when you have it.

## How booking works

- Clients choose a service, then a date and time, then enter their details, and get a confirmation with a reference (e.g. `JE-7KQ2MX`).
- Slot length follows each service's duration. Overlapping and double bookings are rejected on the server, even when two people submit at the same moment.
- Times use Abuja time (WAT).
- Opening hours on the Contact page and footer are read live from the dashboard settings. Default: Monday–Saturday, 9:00 AM–7:00 PM, closed Sunday.

## Database & Hosting (PostgreSQL on Vercel)

- Schema: `prisma/schema.prisma`. Tables: `Booking`, `Settings`, `BlockedDate`, `BlockedSlot`, `DateOverride`, `RateLimit`, `Enquiry`, `Service`, `AcademyClass`, `ClassSession`, `ClassEnrolment`, `AppMeta`.
- Database adapter: `@prisma/adapter-pg` in `lib/db.ts` (uses `DATABASE_URL`).
- Health check endpoint: `GET /api/health` verifies database connectivity.
- To browse or edit data: `npm run db:studio` opens Prisma Studio.
- After changing the schema: `npm run db:migrate -- --name describe-change`.
- On Vercel: connect a PostgreSQL database (such as Neon, Supabase, or Vercel Postgres), set **Root Directory** to `my-app` if deploying from the outer folder, and add `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `NEXT_PUBLIC_SITE_URL`.

## Ready for later

- **Email/SMS confirmations**: add a send step in `app/api/bookings/route.ts` after the booking is saved.
