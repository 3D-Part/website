/**
 * Delivery as the API works it out (api/src/shop/settings/delivery.ts): the
 * courier the customer picks and its price, 0 when free delivery is switched
 * on and the products reach the limit. Settings from before the couriers have
 * one price and the limit always applies (a limit of 0: always free).
 */

export type Courier = {
  id: string;
  name: string;
  price: number;
  description: string;
  logo: string;
  active: boolean;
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
        price: Number(courier.price) || 0,
        description: courier.description ? String(courier.description) : "",
        logo: courier.logo ? String(courier.logo) : "",
        active: true,
      })),
  };
};

/** Free delivery is on and has a limit worth showing ("free over X KM"). */
export const showsFreeLimit = (delivery: Delivery) =>
  delivery.freeDeliveryEnabled && delivery.freeDeliveryLimit > 0;

export const isFreeDelivery = (delivery: Delivery, productsPrice: number) =>
  delivery.freeDeliveryEnabled && productsPrice >= delivery.freeDeliveryLimit;

/**
 * The courier (the picked one, else the first offered) and what the delivery
 * costs: `price` is paid, `fullPrice` is the courier's price before free
 * delivery.
 */
export const deliveryFor = (delivery: Delivery, productsPrice: number, courierId?: string | null) => {
  const courier =
    delivery.couriers.find((one) => one.id === courierId) ?? delivery.couriers[0] ?? null;
  const fullPrice = courier ? courier.price : delivery.cost;
  const free = isFreeDelivery(delivery, productsPrice);
  return { courier, fullPrice, free, price: free ? 0 : fullPrice };
};
