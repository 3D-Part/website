/**
 * Delivery as the API works it out (api/src/shop/settings/delivery.ts): the
 * courier the customer picks and its price, 0 when free delivery is switched
 * on and the products reach the limit (or the courier's own limit). Settings from before the couriers have
 * one price and the limit always applies (a limit of 0: always free).
 */

export type Courier = {
  id: string;
  name: string;
  price: number;
  description: string;
  logo: string;
  active: boolean;
  // free delivery with this courier from this products price; 0: the shop's
  freeFrom: number;
  // never free with this courier: always paid, nothing promised
  noFree: boolean;
  // personal pickup: the customer comes for the parcel, always free
  pickup: boolean;
};

export type Delivery = {
  cost: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryLimit: number;
  couriers: Courier[];
};

export const readDelivery = (raw: any): Delivery => {
  const limit = Number(raw?.freeDeliveryLimit);
  return {
    cost: Number(raw?.cost) || 0,
    freeDeliveryEnabled: typeof raw?.freeDeliveryEnabled === "boolean" ? raw.freeDeliveryEnabled : true,
    freeDeliveryLimit: Number.isFinite(limit) && limit > 0 ? limit : 0,
    couriers: (Array.isArray(raw?.couriers) ? raw.couriers : [])
      .filter((courier: any) => courier && courier.active !== false && courier.name)
      .map((courier: any) => ({
        id: String(courier.id),
        name: String(courier.name),
        price: courier.pickup === true ? 0 : Number(courier.price) || 0,
        description: courier.description ? String(courier.description) : "",
        logo: courier.logo ? String(courier.logo) : "",
        active: true,
        freeFrom: Number(courier.freeFrom) > 0 ? Number(courier.freeFrom) : 0,
        noFree: courier.noFree === true,
        pickup: courier.pickup === true,
      })),
  };
};

/**
 * The products price from which the delivery is free: the courier's own limit
 * when it has one, else the shop's when switched on; 0 when there is none to
 * show (also the old "always free" limit of 0).
 */
export const freeLimitFor = (delivery: Delivery, courier?: Courier | null) =>
  courier?.noFree
    ? 0
    : courier && courier.freeFrom > 0
    ? courier.freeFrom
    : delivery.freeDeliveryEnabled && delivery.freeDeliveryLimit > 0
      ? delivery.freeDeliveryLimit
      : 0;

/** There is a limit worth showing ("free over X KM"). */
export const showsFreeLimit = (delivery: Delivery, courier?: Courier | null) =>
  freeLimitFor(delivery, courier) > 0;

/** The lowest limit of the offered couriers (or the shop's), 0 for none. */
export const lowestFreeLimit = (delivery: Delivery) => {
  const limits = (delivery.couriers.length ? delivery.couriers : [null])
    .map((courier) => freeLimitFor(delivery, courier))
    .filter((limit) => limit > 0);
  return limits.length ? Math.min(...limits) : 0;
};

/** Same as the API: the courier's own limit, else the shop's switch and limit. */
export const isFreeDelivery = (delivery: Delivery, productsPrice: number, courier?: Courier | null) =>
  courier?.noFree
    ? false
    : courier && courier.freeFrom > 0
    ? productsPrice >= courier.freeFrom
    : delivery.freeDeliveryEnabled && productsPrice >= delivery.freeDeliveryLimit;

/**
 * The courier (the picked one, else the first offered) and what the delivery
 * costs: `price` is paid, `fullPrice` is the courier's price before free
 * delivery.
 */
export const deliveryFor = (delivery: Delivery, productsPrice: number, courierId?: string | null) => {
  const courier =
    delivery.couriers.find((one) => one.id === courierId) ?? delivery.couriers[0] ?? null;
  const fullPrice = courier ? courier.price : delivery.cost;
  const free = isFreeDelivery(delivery, productsPrice, courier);
  return { courier, fullPrice, free, price: free ? 0 : fullPrice };
};
