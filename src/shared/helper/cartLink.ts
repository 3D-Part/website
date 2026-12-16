/**
 * The cart link: /korpa?dodaj=<product id>:<amount>,<product id>:<amount>
 * opens the shop with these products in the cart. The chat assistant gives it,
 * and any AI or partner can build it from the product ids (the feed has them).
 * An amount left out means 1; at most 99 a product and 20 products.
 */
export type CartLinkItem = { productId: string; amount: number };

const ID = /^[A-Za-z0-9-]{1,64}$/;

export const parseCartLink = (value: string | null | undefined): CartLinkItem[] => {
  const items = new Map<string, number>();
  String(value ?? "")
    .split(/[,;\s]+/)
    .filter(Boolean)
    .slice(0, 20)
    .forEach((part) => {
      const [id, count] = part.split(":");
      if (!ID.test(id ?? "")) return;
      const amount = Math.round(Number(count ?? 1));
      if (!Number.isFinite(amount) || amount < 1) return;
      items.set(id, Math.min(99, (items.get(id) ?? 0) + amount));
    });
  return Array.from(items, ([productId, amount]) => ({ productId, amount }));
};

export const cartLinkPath = (items: CartLinkItem[]) =>
  `/korpa?dodaj=${items.map((item) => `${item.productId}:${item.amount}`).join(",")}`;
