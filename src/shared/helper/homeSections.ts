import API from "./api";

/**
 * The admin's own product sliders on the home page (settings `homeSections`).
 * "Pogledaj sve" opens /shop/all?section=<id> with only the section's products.
 */
export type HomeSection = {
  id: string;
  title: string;
  active: boolean;
  productIds: string[];
};

/** The sections the site shows: switched on and with products. */
export const shownHomeSections = (settings: any): HomeSection[] =>
  (Array.isArray(settings?.homeSections) ? settings.homeSections : []).filter(
    (section: any) =>
      section &&
      section.active !== false &&
      typeof section.title === "string" &&
      Array.isArray(section.productIds) &&
      section.productIds.length > 0
  );

export const fetchHomeSections = async (): Promise<HomeSection[]> => {
  const data: any = await API.get("shop/settings");
  return shownHomeSections(data?.settings);
};

/** The products of a section in the admin's order, with their sale price; unpublished ones are left out. */
export const fetchSectionProducts = async (ids: string[]): Promise<any[]> => {
  const found: Record<string, any> = {};
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const data: any = await API.get("shop/products", {
      "filters[id][in]": chunk.join(","),
      limit: chunk.length,
      offset: 0,
    });
    (data?.rows ?? []).forEach((product: any) => {
      found[product.id] = product;
    });
  }
  return ids
    .map((id) => found[id])
    .filter(Boolean)
    .map((product) =>
      product.productOnSale?.length
        ? { ...product, salePrice: product.productOnSale[0].discountedPrice }
        : product
    );
};
