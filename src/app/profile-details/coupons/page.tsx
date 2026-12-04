"use client";
import Coupon from "@/app/profile-details/coupons/Coupon";
import Button from "@/components/common/button/Button";
import Container from "@/components/common/container/Container";
import Spinner from "@/components/common/spinner/Spinner";
import Heading2 from "@/components/common/text/heading/Heading2";
import { notify } from "@/components/common/toast/Toastify";
import { couponsService } from "@/shared/services/couponsService";
import { CouponType } from "@/shared/types";
import { FC, useCallback, useEffect, useState } from "react";

const used = (coupon: CouponType) => !!coupon.userPromotionCode?.length && coupon.userPromotionCode.every((own) => own.isRedeemed);
const until = (coupon: CouponType) => new Date(coupon.endsAt).toLocaleDateString("de-DE");

/**
 * The customer's promo codes: they save a code they got (a flyer, Instagram,
 * an e-mail) and use it at the checkout, one code per order, each code once.
 */
const Coupons: FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [coupons, setCoupons] = useState<CouponType[]>([]);
  const [code, setCode] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await couponsService.fetchCoupons();
      setCoupons(res.rows);
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    const typed = code.trim();
    if (!typed || saving) return;
    setSaving(true);
    try {
      const coupon = await couponsService.claimCoupon(typed);
      notify(`Kod ${coupon.code} je sačuvan. Iskoristite ga pri narudžbi.`, { type: "success", toastId: `claim-${coupon.code}` });
      setCode("");
      await load();
    } catch (error: any) {
      const reason = error?.response?.data?.errors?.[0]?.message;
      const message = typeof reason === "string" && reason ? reason : "Kod nije validan.";
      notify(message, { type: "error", toastId: `claim-${message}` });
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center w-screen h-[calc(100vh-150px)] overflow-hidden">
        <Spinner />
      </div>
    );
  }

  const unused = coupons.filter((coupon) => !used(coupon));
  const spent = coupons.filter(used);

  return (
    <div className="w-full bg-neutral-900">
      <Container className="flex !max-w-auto flex-col items-center min-h-screen gap-8 py-6 bg-neutral-900 px-9 lg:items-start ">
        <Heading2 className="">Promo kodovi</Heading2>

        <div className="flex flex-col w-full max-w-md gap-2">
          <label htmlFor="promo-code" className="text-sm text-neutral-300">
            Imate promo kod? Sačuvajte ga ovdje i iskoristite pri narudžbi.
          </label>
          <div className="flex items-center gap-3">
            <input
              id="promo-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                e.preventDefault();
                save();
              }}
              placeholder="Promo kod"
              maxLength={60}
              className="w-full h-10 px-4 py-3 text-white uppercase placeholder:normal-case rounded-lg border border-primary-500 bg-transparent"
            />
            <Button onClick={save} disabled={saving || !code.trim()} size="M" type="secondary" className="w-[100px] h-10">
              Dodaj
            </Button>
          </div>
        </div>

        <div className="flex flex-col w-full gap-3 lg:items-start">
          <p className="text-lg font-semibold text-white font-exo2">Možete iskoristiti</p>
          {unused.length ? (
            unused.map((coupon) => (
              <Coupon active percent={Number(coupon.discountPercentage)} key={coupon.id}>
                <p className="font-semibold text-white">{coupon.code}</p>
                <p className="text-xs text-neutral-400">
                  Važi do {until(coupon)}
                  {coupon.firstOrderOnly ? " · samo za prvu narudžbu" : ""}
                </p>
              </Coupon>
            ))
          ) : (
            <p className="text-sm text-neutral-400">Trenutno nemate promo kodova za iskoristiti.</p>
          )}
          <p className="text-xs text-neutral-400 max-w-md">
            Na jednu narudžbu ide jedan promo kod: upišite ga ili izaberite pri narudžbi. Svaki kod možete iskoristiti jednom.
          </p>
        </div>

        {spent.length > 0 && (
          <div className="flex flex-col w-full gap-3 lg:items-start">
            <p className="text-lg font-semibold text-white font-exo2">Iskorišteni</p>
            {spent.map((coupon) => (
              <Coupon active={false} percent={Number(coupon.discountPercentage)} key={coupon.id}>
                <p className="font-semibold text-neutral-300 line-through">{coupon.code}</p>
              </Coupon>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
};

export default Coupons;
