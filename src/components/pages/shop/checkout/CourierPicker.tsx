"use client";

import { useEffect } from "react";
import useSettingsApi from "@/redux/api/useSettingsApi";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { cartProductsSelector, cartProductsPriceSelector, courierIdSelector } from "@/redux/slices/cart/cartSelectors";
import { changeCourier } from "@/redux/slices/cart/cartSlice";
import { imageToAmazonURl } from "@/shared/helper/imageToAmazonUrl";
import { freeLimitFor, isFreeDelivery, readDelivery } from "@/shared/helper/delivery";

/**
 * The couriers of Settings → Delivery to pick from at the checkout: logo,
 * name, price (crossed out when the delivery is free) and the admin's
 * description. The first one is picked until the customer picks another.
 * Nothing is shown when the shop has no couriers.
 */
const CourierPicker = () => {
  const { settings } = useSettingsApi();
  const delivery = readDelivery(settings.settings.delivery);
  const picked = useAppSelector(courierIdSelector);
  const cart = useAppSelector(cartProductsSelector);
  // the products price as the cart works it out (sale and tier prices)
  const productsPrice = useAppSelector(cartProductsPriceSelector);
  const dispatch = useAppDispatch();

  const couriers = delivery.couriers;
  const current = couriers.find((courier) => courier.id === picked) ?? couriers[0];
  // each courier can have its own free delivery limit
  const freeWith = (courier: (typeof couriers)[number]) =>
    cart.length > 0 && isFreeDelivery(delivery, productsPrice, courier);

  // a courier that is no longer offered is not kept
  useEffect(() => {
    if (picked && couriers.length && !couriers.some((courier) => courier.id === picked)) {
      dispatch(changeCourier(null));
    }
  }, [picked, couriers, dispatch]);

  if (!couriers.length) return null;

  return (
    <fieldset className="mt-8">
      <legend className="mb-1 text-xl font-semibold text-white">Dostava</legend>
      <p className="mb-3 text-sm text-neutral-400">
        Izaberite kojom poštom da stigne.
      </p>
      <div className="flex flex-col gap-3">
        {couriers.map((courier) => {
          const selected = courier.id === current?.id;
          const free = freeWith(courier);
          const limit = freeLimitFor(delivery, courier);
          return (
            <label
              key={courier.id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors sm:p-4 ${
                selected
                  ? "border-primary-500 bg-primary-500/10"
                  : "border-neutral-600 bg-neutral-800 hover:border-neutral-400"
              }`}
            >
              <input
                type="radio"
                name="courier"
                value={courier.id}
                checked={selected}
                onChange={() => dispatch(changeCourier(courier.id))}
                className="mt-1 h-4 w-4 shrink-0 accent-primary-500"
              />
              {courier.logo ? (
                <span className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-white p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageToAmazonURl(courier.logo)} alt={courier.name} className="max-h-full max-w-full object-contain" />
                </span>
              ) : courier.pickup ? (
                // a shop instead of a courier's logo
                <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded bg-primary-500/15 text-primary-400">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold text-white">{courier.name}</span>
                  <span className="font-exo2 font-semibold whitespace-nowrap">
                    {courier.price === 0 ? (
                      <span className="text-success-500">Besplatno</span>
                    ) : free ? (
                      <>
                        <span className="mr-2 text-sm text-neutral-400 line-through">{courier.price.toFixed(2)} KM</span>
                        <span className="text-success-500">Besplatno</span>
                      </>
                    ) : (
                      <span className="text-white">{courier.price.toFixed(2)} KM</span>
                    )}
                  </span>
                </span>
                {courier.description ? (
                  <span className="mt-1 block whitespace-pre-line text-sm text-neutral-300">{courier.description}</span>
                ) : null}
                {courier.price > 0 && limit > 0 && !free ? (
                  <span className="mt-1 block text-xs text-success-500">
                    Besplatna dostava za narudžbe od {limit.toFixed(2)} KM
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
};

export default CourierPicker;
