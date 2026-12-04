"use client";

import { useState } from "react";
import { notify } from "@/components/common/toast/Toastify";
import { userService } from "@/shared/services/userService";

/**
 * In the profile: the customer's answer to the shop's e-mails, changed at
 * once (a yes before the first order also gives the welcome code).
 */
const EmailConsentToggle = ({ initial }: { initial: boolean | null | undefined }) => {
  const [value, setValue] = useState<boolean>(!!initial);
  const [busy, setBusy] = useState(false);

  const change = async (next: boolean) => {
    setBusy(true);
    try {
      const answer = await userService.setMarketingConsent(next);
      setValue(answer.marketingConsent);
      notify(
        answer.welcomeCode
          ? `Prijavljeni ste. Vaš kod za ${answer.welcomeCode.discountPercentage}% na prvu narudžbu: ${answer.welcomeCode.code}`
          : next
            ? "Prijavljeni ste na mejlove o akcijama i novitetima."
            : "Odjavljeni ste s mejlova o akcijama i novitetima.",
        { type: "success" }
      );
    } catch {
      notify("Nije uspjelo, pokušajte ponovo.", { type: "error" });
    }
    setBusy(false);
  };

  return (
    <label className="flex items-start gap-3 mt-8 max-w-[640px] cursor-pointer select-none">
      <input
        type="checkbox"
        checked={value}
        disabled={busy}
        onChange={(e) => change(e.target.checked)}
        className="mt-1 h-5 w-5 shrink-0 accent-primary-500"
      />
      <span>
        <span className="block font-semibold text-white">Želim primati mejlove o akcijama i novitetima</span>
        <span className="block text-sm text-neutral-400">Popusti i novi artikli stižu vam prvi. Odjava u svakom trenutku, ovdje.</span>
      </span>
    </label>
  );
};

export default EmailConsentToggle;
