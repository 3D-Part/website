import { ProductInterface } from "@/shared/interfaces/productsInterface";

const words = (name: string) =>
  name.toLowerCase().replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

const sharedLead = (a: string[], b: string[]) => {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
};

/**
 * The products of the same line as `product`: same manufacturer and category,
 * and a name that starts the same way ("Azurefilm Refill PLA …" lists every
 * colour of that PLA, "Elegoo Standard Resin …" every colour of that resin).
 * The colour is the tail of the name, so the shared start is what counts:
 * the name without its last word, but at least two and at most three words.
 */
export function productFamily(
  product: ProductInterface,
  candidates: ProductInterface[]
): ProductInterface[] {
  const own = words(product.name);
  const need = Math.max(2, Math.min(3, own.length - 1));

  const scored = candidates
    .filter((p) => p.id !== product.id)
    .map((p) => ({ p, lead: sharedLead(own, words(p.name)) }))
    .filter(({ p, lead }) => lead >= need || (product.sku && p.sku === product.sku))
    .sort((a, b) => b.lead - a.lead || a.p.name.localeCompare(b.p.name));

  return [product, ...scored.map(({ p }) => p)];
}
