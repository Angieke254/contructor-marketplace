import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { ContactForm } from "@/components/marketing/ContactForm";

export const metadata: Metadata = { title: "Contact — Contractor Marketplace" };

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:py-16 md:grid-cols-5">
      <aside className="md:col-span-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Get in touch
        </h1>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          Questions about how the marketplace works, an issue with a job, or
          want to partner with us? Send a note and we&apos;ll point you to the
          right person.
        </p>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base">Office hours</CardTitle>
            <CardDescription>When we read messages.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            <p>Monday – Friday, 9:00 – 17:00 EAT</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-500">
              We reply within one business day.
            </p>
          </CardContent>
        </Card>
      </aside>

      <section className="md:col-span-3">
        <Card>
          <CardHeader>
            <CardTitle>Send us a message</CardTitle>
            <CardDescription>
              All fields except company are required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ContactForm />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
