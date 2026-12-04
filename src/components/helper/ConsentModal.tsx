"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ConsentAnswer, userService } from "@/shared/services/userService";

// not on the pages where a window would be in the way of buying or of the account
const HIDDEN_ON = ["/shop/checkout", "/login", "/reset-password", "/verify"];
const isHiddenOn = (pathname: string | null) =>
  !!pathname && HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(path + "/"));

// closed without an answer: asked again after a week
const SNOOZE_KEY = "consentModal.snoozedUntil";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const DELAY_MS = 4000;

const snoozed = () => {
  try {
    return Number(localStorage.getItem(SNOOZE_KEY) || 0) > Date.now();
  } catch {
    return false;
  }
};

/**
 * Asks a logged in customer who has not answered yet whether they want the
 * shop's e-mails. Yes puts them on the newsletter list and, before their first
 * order, shows the welcome code (it is e-mailed too). The answer is kept on
 * the account and can be changed in the profile.
 */
const ConsentModal = () => {
  const { status } = useSession();
  const pathname = usePathname();
  const [ask, setAsk] = useState(false);
  const [due, setDue] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [answer, setAnswer] = useState<ConsentAnswer | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (status !== "authenticated" || snoozed()) return;
    let live = true;
    userService
      .getUserProfile()
      .then((profile) => {
        if (live && profile && profile.role === "user" && profile.marketingConsent === null) setAsk(true);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [status]);

  useEffect(() => {
    if (!ask) return;
    const timer = setTimeout(() => setDue(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [ask]);

  const close = () => {
    if (!answer) {
      try {
        localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
      } catch {}
    }
    setAsk(false);
  };

  const send = async (consent: boolean) => {
    if (state === "sending") return;
    setState("sending");
    try {
      const result = await userService.setMarketingConsent(consent);
      setState("idle");
      if (!consent || !result?.welcomeCode) {
        setAnswer(result);
        // nothing more to show for a no or a yes without a code
        setTimeout(() => setAsk(false), consent ? 2500 : 0);
        return;
      }
      setAnswer(result);
    } catch {
      setState("error");
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  if (!ask || !due || (isHiddenOn(pathname) && !answer)) return null;

  const code = answer?.welcomeCode;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-3 bg-black/60 backdrop-blur-[2px] sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mejlovi o akcijama i novitetima"
        className="relative w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/10 bg-[#0f1220] shadow-[0_18px_50px_-12px_rgba(0,0,0,0.8)] animate-[newsletterIn_.35s_ease-out]"
      >
        <div aria-hidden className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary-500 via-[#7c5cff] to-primary-400" />
        <div aria-hidden className="pointer-events-none absolute -top-16 -right-12 h-40 w-40 rounded-full bg-primary-500/25 blur-3xl" />
        <button
          type="button"
          onClick={close}
          aria-label="Zatvori"
          className="absolute z-10 flex items-center justify-center w-8 h-8 rounded-full top-2.5 right-2.5 text-neutral-400 hover:text-white hover:bg-white/10"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div className="relative p-5 sm:p-6">
          {code ? (
            <div className="text-center">
              <p className="text-lg font-bold text-white sm:text-xl">Hvala! Vaš poklon za prvu narudžbu</p>
              <p className="mt-1.5 text-sm text-neutral-300">
                {code.discountPercentage}% popusta na prvu narudžbu. Kod smo poslali i na vaš mejl.
              </p>
              <button
                type="button"
                onClick={() => copy(code.code)}
                className="mx-auto mt-4 flex items-center gap-3 rounded-xl border-2 border-dashed border-primary-400 bg-primary-500/10 px-5 py-3 font-exo2 text-2xl font-bold tracking-[3px] text-white hover:bg-primary-500/20"
              >
                {code.code}
                <span className="text-xs font-semibold tracking-normal text-primary-300">{copied ? "Kopirano" : "Kopiraj"}</span>
              </button>
              <p className="mt-3 text-xs text-neutral-400">Upišite ga u polje Promo kod pri narudžbi.</p>
              <button
                type="button"
                onClick={() => setAsk(false)}
                className="mt-5 h-11 w-full rounded-xl bg-primary-500 text-sm font-semibold text-white hover:bg-primary-600"
              >
                Super, hvala
              </button>
            </div>
          ) : answer ? (
            <p className="pr-8 text-sm font-semibold text-white sm:text-base">
              {answer.marketingConsent ? "Hvala! Javljamo vam prvi za akcije i novitete." : "U redu, nećemo vam slati takve mejlove."}
            </p>
          ) : (
            <>
              <div className="flex items-start gap-3 pr-8">
                <span className="flex items-center justify-center w-11 h-11 rounded-xl shrink-0 bg-gradient-to-br from-primary-500 to-[#7c5cff] text-white shadow-lg shadow-primary-500/30">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 7l9 6 9-6" strokeLinejoin="round" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="text-base font-bold leading-snug text-white sm:text-lg">
                    Želite li primati mejlove o akcijama i novitetima?
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-300">
                    Popusti i novi artikli stižu vam prvi. Ako još niste kupovali kod nas, dobijate i{" "}
                    <strong className="text-white">kod za 5% popusta</strong> na prvu narudžbu.
                  </p>
                  <p className="mt-1.5 text-xs text-neutral-500">Odgovor možete promijeniti kad god želite u svom profilu.</p>
                </div>
              </div>
              <div className="flex flex-col-reverse gap-2 mt-5 sm:flex-row">
                <button
                  type="button"
                  disabled={state === "sending"}
                  onClick={() => send(false)}
                  className="h-11 flex-1 rounded-xl border border-white/15 text-sm font-semibold text-neutral-300 hover:bg-white/5 hover:text-white disabled:opacity-60"
                >
                  Ne, hvala
                </button>
                <button
                  type="button"
                  disabled={state === "sending"}
                  onClick={() => send(true)}
                  className="h-11 flex-1 rounded-xl bg-primary-500 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 hover:bg-primary-600 disabled:opacity-60"
                >
                  {state === "sending" ? "Šaljem..." : "Da, želim"}
                </button>
              </div>
              {state === "error" && (
                <p className="mt-2 text-xs text-error-400">Nije uspjelo. Pokušajte ponovo.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConsentModal;
