"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAppSelector } from "@/redux/hooks";
import { cartModalVisibleSelector } from "@/redux/slices/cart/cartSelectors";
import { newsletterService } from "@/shared/services/newsletterService";
import {
  NEWSLETTER_POPUP_DELAY_MS,
  NEWSLETTER_POPUP_SCROLL,
  markNewsletterDismissed,
  markNewsletterSubscribed,
  newsletterPopupAllowed,
  newsletterPopupSince,
} from "@/shared/helper/newsletterPopup";

// pages where a popup would be in the way of buying or of the account
const HIDDEN_ON = ["/shop/checkout", "/login", "/profile-details", "/reset-password", "/verify"];
const isHiddenOn = (pathname: string | null) =>
  !!pathname && HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(path + "/"));

/**
 * The newsletter sign-up over the whole screen: the page darkens and a large
 * card asks for the e-mail; after the sign-up it thanks and closes by itself.
 * Esc, the cross, "Ne, hvala" or a click beside the card close it. It comes after 20 seconds on the
 * site or once 40% of a page is scrolled, whichever is first, never on the
 * checkout, the cart or the account pages. Closed, it stays away for 30 days;
 * after a sign-up (here or in the footer) it never comes back. The address
 * goes to the same endpoint as the footer's form, and so to Zoho Campaigns.
 */
const NewsletterPopup = () => {
  const pathname = usePathname();
  // a logged in customer is asked by the consent window instead
  const { status } = useSession();
  const cartOpen = useAppSelector(cartModalVisibleSelector);
  // allowed for this visitor (not closed lately, not signed up)
  const [allowed, setAllowed] = useState(false);
  // the time or the scroll has come
  const [due, setDue] = useState(false);
  const [closed, setClosed] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  useEffect(() => {
    setAllowed(newsletterPopupAllowed());
  }, []);

  const hiddenHere = isHiddenOn(pathname);

  // 20 seconds on the site, counted from the first page of the visit
  useEffect(() => {
    if (!allowed || due) return;
    const wait = Math.max(0, newsletterPopupSince() + NEWSLETTER_POPUP_DELAY_MS - Date.now());
    const timer = setTimeout(() => setDue(true), wait);
    return () => clearTimeout(timer);
  }, [allowed, due]);

  // or 40% of a page scrolled
  useEffect(() => {
    if (!allowed || due || hiddenHere) return;
    const onScroll = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (room > 0 && window.scrollY / room >= NEWSLETTER_POPUP_SCROLL) setDue(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [allowed, due, hiddenHere]);

  const close = () => {
    if (state !== "done") markNewsletterDismissed();
    setClosed(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      await newsletterService.subscribeToNewsletter(email.trim());
      markNewsletterSubscribed();
      setState("done");
      setTimeout(() => setClosed(true), 4000);
    } catch {
      setState("error");
    }
  };

  const visible = allowed && due && !closed && !hiddenHere && !cartOpen && status === "unauthenticated";

  // over the whole screen: the page does not scroll under it, Esc closes it
  useEffect(() => {
    if (!visible) return;
    document.body.classList.add("overflow-hidden");
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("overflow-hidden");
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-[newsletterIn_.35s_ease-out]"
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Prijava na newsletter"
        className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-[#0f1220] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]"
      >
        {/* the blue glow and line of the site's buttons */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary-500 via-[#7c5cff] to-primary-400" />
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-primary-500/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-[#7c5cff]/20 blur-3xl" />

        <button
          type="button"
          onClick={close}
          aria-label="Zatvori"
          className="absolute z-10 flex items-center justify-center w-10 h-10 rounded-full top-3 right-3 text-neutral-400 hover:text-white hover:bg-white/10"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative px-6 py-8 text-center sm:px-10 sm:py-10">
          {state === "done" ? (
            <div className="flex flex-col items-center gap-4 py-6">
              <span className="flex items-center justify-center w-16 h-16 rounded-full bg-success-500/20 text-success-400">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                  <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="text-2xl font-bold text-white">Hvala, prijavljeni ste!</p>
              <p className="text-neutral-300">Javljamo vam prvi za akcije, popuste i nove artikle.</p>
            </div>
          ) : (
            <>
              <span className="inline-flex items-center justify-center w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary-500 to-[#7c5cff] text-white shadow-lg shadow-primary-500/30">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="mt-5 text-2xl font-bold leading-tight text-white sm:text-3xl">
                Budite prvi koji saznaju za akcije i novitete
              </p>
              <p className="mt-3 text-sm leading-relaxed text-neutral-300 sm:text-base">
                Prijavite se na 3D Part newsletter i popusti, akcije i novi artikli stižu vam prvi na mejl.
              </p>
              <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-5 text-sm text-neutral-200">
                {["Akcije prije svih", "Novi filamenti i printeri", "Bez spama, odjava jednim klikom"].map((perk) => (
                  <li key={perk} className="flex items-center gap-1.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className="text-success-400" aria-hidden>
                      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {perk}
                  </li>
                ))}
              </ul>
              <form onSubmit={submit} className="flex flex-col gap-3 mt-7 sm:flex-row">
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (state === "error") setState("idle");
                  }}
                  placeholder="Vaš e-mail"
                  aria-label="E-mail"
                  className="w-full sm:flex-1 min-w-0 h-12 px-4 text-base text-white border rounded-xl bg-white/5 border-white/15 placeholder:text-neutral-500 focus:outline-none focus:ring-0 focus:border-primary-500"
                />
                <button
                  type="submit"
                  disabled={state === "sending"}
                  className="h-12 px-7 text-base font-semibold text-white rounded-xl shrink-0 bg-primary-500 hover:bg-primary-600 disabled:opacity-60 shadow-lg shadow-primary-500/25"
                >
                  {state === "sending" ? "Šaljem..." : "Prijavi se"}
                </button>
              </form>
              {state === "error" && (
                <p className="mt-2 text-sm text-error-400">Prijava nije uspjela. Provjerite adresu i pokušajte ponovo.</p>
              )}
              <button type="button" onClick={close} className="mt-5 text-sm text-neutral-400 underline-offset-2 hover:text-white hover:underline">
                Ne, hvala
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewsletterPopup;
