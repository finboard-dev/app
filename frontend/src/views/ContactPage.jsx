"use client";

import React from "react";
import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import BookDemoDialog from "@/components/landing/BookDemoDialog";
import { CONTACT_EMAIL, DEMO_URL, LINKEDIN_URL } from "@/lib/agentContent.mjs";
import { START_PATH, TRIAL_DAYS } from "@/data/trial";

const P = ({ children }) => (
  <p className="mt-4 text-[14.5px] leading-relaxed text-[#0A0A0A]/75">{children}</p>
);

const H2 = ({ children }) => (
  <h2 className="mt-10 font-serif-display text-xl sm:text-2xl tracking-tight text-[#0A0A0A]">{children}</h2>
);

const LINK = "underline underline-offset-2";

export default function ContactPage() {
  const [demoOpen, setDemoOpen] = React.useState(false);
  const openDemo = () => setDemoOpen(true);

  return (
    <div className="min-h-screen bg-sand text-[#0A0A0A]" data-testid="contact-page">
      <Navbar onBookDemo={openDemo} />

      <main>
        <section className="max-w-3xl mx-auto px-6 lg:px-10 py-12 lg:py-16">
          <h1 className="font-serif-display text-4xl sm:text-5xl leading-[1.03] tracking-tight" data-testid="contact-heading">
            Contact FinBoard
          </h1>

          <H2>Support</H2>
          <P>
            For questions about the product, your account, billing or your data, email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={LINK}>{CONTACT_EMAIL}</a>. Tell us the email address
            on your FinBoard account and the QuickBooks company the question is about, so we can find it quickly.
          </P>

          <H2>Book a demo</H2>
          <P>
            To see FinBoard on a group like yours, <a href={DEMO_URL} target="_blank" rel="noreferrer" className={LINK}>pick a time on our calendar</a>.
            The call is 30 minutes. Bring your entity count and the reports you close with, and we will show
            consolidation, month-end close and reporting on that shape.
          </P>

          <H2>Try it yourself</H2>
          <P>
            You can <Link href={START_PATH} className={LINK}>start a free trial</Link> without talking to us: install the
            FinBoard add-on for Google Sheets, connect your QuickBooks Online companies and see consolidated numbers.
            The trial is free for {TRIAL_DAYS} days. Plans are on the <Link href="/pricing" className={LINK}>pricing page</Link>.
          </P>

          <H2>Company</H2>
          <P>
            Who we are and why we built FinBoard is on the <Link href="/about" className={LINK}>about page</Link>. News
            and updates are on <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className={LINK}>LinkedIn</a>.
          </P>
          <P>
            How we handle personal and financial data is in the <Link href="/privacy" className={LINK}>Privacy Policy</Link>.
            The rules for using the product are in the <Link href="/terms" className={LINK}>Terms of Service</Link>, and
            refunds are covered in the <Link href="/refund-policy" className={LINK}>Refund Policy</Link>.
          </P>
        </section>
      </main>

      <Footer />
      <BookDemoDialog open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
