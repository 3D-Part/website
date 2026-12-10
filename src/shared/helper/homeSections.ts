import API from "./api";

/**
 * The admin's own product groups (settings `homeSections`, made on Product
 * groups in the admin). `active`: a slider on the home page; `published`: its
 * own page, /shop/grupa/<id>. Its slider's "Pogledaj sve" opens that page.
 */
export type HomeSection = {
  id: string;
  title: string;
  active: boolean;
  published?: boolean;
  productIds: string[];
};

/** A group has its page when it is published or on the home page (its "Pogledaj sve" opens it). */
export const groupHasPage = (group: any): boolean =>
  !!group && typeof group.id === "string" && (group.published === true || group.active !== false);

export const groupHref = (id: string) => `/shop/grupa/${encodeURIComponent(id)}`;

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

/** The group of a page or of ?section=: any group that has a page. */
export const fetchGroup = async (id: string): Promise<HomeSection | null> => {
  const data: any = await API.get("shop/settings");
  const groups: any[] = Array.isArray(data?.settings?.homeSections) ? data.settings.homeSections : [];
  return groups.find((group) => group?.id === id && groupHasPage(group)) ?? null;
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
