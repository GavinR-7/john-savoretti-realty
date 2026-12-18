"use client";

/*
  The page shown when a route fails to render, most likely because the
  listings database did not answer. Without this file Next shows a bare
  "Application error" page with no way to reach the office.

  It sits inside the root layout, so the header, footer and the mobile call
  bar stay on screen. It promises nothing about when listings come back: it
  gives both office numbers and a way to try again.
*/

import { useEffect } from "react";

import { business } from "@/data/site";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // The digest matches the entry in the server log. Nothing else is exposed.
    console.error("Route failed to render", error.digest ?? "");
  }, [error]);

  return (
    <section className="bg-fog">
      <div className="mx-auto max-w-3xl section-y px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-deep">
          Something went wrong
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-harbor sm:text-4xl">
          This page is not loading right now.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-mist">
          Our listings may be briefly unavailable. The office can help with any
          property by phone.
        </p>

        <dl className="mt-8 space-y-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-mist">
              Nassau office
            </dt>
            <dd className="mt-1">
              <a
                href={business.phoneNassauHref}
                className="inline-flex min-h-11 items-center text-lg font-semibold text-atlantic underline underline-offset-4"
              >
                {business.phoneNassau}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-mist">
              Suffolk office
            </dt>
            <dd className="mt-1">
              <a
                href={business.phoneSuffolkHref}
                className="inline-flex min-h-11 items-center text-lg font-semibold text-atlantic underline underline-offset-4"
              >
                {business.phoneSuffolk}
              </a>
            </dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={reset}
          className="mt-8 inline-flex min-h-11 items-center rounded-full bg-harbor px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-atlantic"
        >
          Try again
        </button>
      </div>
    </section>
  );
}
