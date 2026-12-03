"use client";

import React from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import BookDemoDialog from "@/components/landing/BookDemoDialog";

/** Shared layout and text styles for the /mcp and /developers pages. */
export const P = ({ children }) => (
  <p className="mt-4 text-[14.5px] leading-relaxed text-[#0A0A0A]/75">{children}</p>
);

export const H2 = ({ id, children }) => (
  <h2 id={id} className="mt-10 font-serif-display text-xl sm:text-2xl tracking-tight text-[#0A0A0A]">{children}</h2>
);

export const UL = ({ items }) => (
  <ul className="mt-3 list-disc pl-6 space-y-1.5 text-[14.5px] leading-relaxed text-[#0A0A0A]/75">
    {items.map((item, i) => (
      <li key={i}>{item}</li>
    ))}
  </ul>
);

export const Code = ({ children }) => (
  <code className="rounded bg-[#0A0A0A]/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-[#0A0A0A] break-all">{children}</code>
);

export const LINK = "underline underline-offset-2";

export function DocsPage({ testId, title, children }) {
  const [demoOpen, setDemoOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-sand text-[#0A0A0A]" data-testid={testId}>
      <Navbar onBookDemo={() => setDemoOpen(true)} />
      <main>
        <section className="max-w-3xl mx-auto px-6 lg:px-10 py-12 lg:py-16">
          <h1 className="font-serif-display text-4xl sm:text-5xl leading-[1.03] tracking-tight">{title}</h1>
          {children}
        </section>
      </main>
      <Footer />
      <BookDemoDialog open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
