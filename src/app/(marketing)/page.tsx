import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  ContractorIllustration,
  ClientAndHouseIllustration,
  ElectricianIllustration,
  PlumberIllustration,
  MasonIllustration,
} from "@/components/marketing/HeroIllustrations";

const TRADES = [
  {
    name: "Electrical",
    blurb: "Wiring, lighting, repairs, installations.",
    Illustration: ElectricianIllustration,
  },
  {
    name: "Plumbing",
    blurb: "Leaks, fittings, drainage, bathroom work.",
    Illustration: PlumberIllustration,
  },
  {
    name: "Masonry",
    blurb: "Walls, paving, foundations, finishes.",
    Illustration: MasonIllustration,
  },
] as const;

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
      {/*
        Hero band: wine gradient background, white text, white CTA.
        Sits on top of the body's emerald-50 (pink-wine) tint to give
        the landing page a clear on-brand color statement without
        overwhelming the cards below. The radial overlay adds a
        subtle highlight so the gradient doesn't read as flat.
      */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-emerald-500 px-6 py-16 text-center text-white shadow-lg sm:py-20">
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_60%)]"
          aria-hidden
        />
        <div className="relative">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Find the right contractor.
            <br />
            Get the job done.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-emerald-50">
            A marketplace for clients to post construction jobs and contractors to submit quotes. Pay
            securely with M-Pesa.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex h-12 items-center justify-center rounded-md bg-white px-6 text-base font-semibold text-emerald-700 shadow-sm transition-colors hover:bg-emerald-50"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="text-sm font-medium text-white underline-offset-4 hover:underline"
            >
              I already have an account →
            </Link>
          </div>
        </div>
      </section>

      {/*
        Cards section sits on the body's pink-wine tint, with cards
        floating on `bg-white`. Wine accents in the icons tie the
        section back to the hero.
      */}
      <section className="mt-12 grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>For clients</CardTitle>
                <CardDescription>Post jobs and review quotes.</CardDescription>
              </div>
              <ClientAndHouseIllustration />
            </div>
          </CardHeader>
          <CardContent>
            Describe what you need built or fixed, set a budget, and let qualified contractors come
            to you.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-3">
              <div>
                <CardTitle>For contractors</CardTitle>
                <CardDescription>Find work and submit quotes.</CardDescription>
              </div>
              <ContractorIllustration />
            </div>
          </CardHeader>
          <CardContent>
            Browse open jobs in your trade, send a price, and get hired. Build a public profile to
            attract repeat clients.
          </CardContent>
        </Card>
      </section>

      <section className="mt-16">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            Browse by trade
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-zinc-600">
            A few of the trades you can hire for. Sign up to see live jobs in your area.
          </p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {TRADES.map(({ name, blurb, Illustration }) => (
            <li key={name}>
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle>{name}</CardTitle>
                      <CardDescription>{blurb}</CardDescription>
                    </div>
                    <Illustration />
                  </div>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}