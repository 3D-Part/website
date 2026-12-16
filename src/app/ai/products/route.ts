import { NextRequest, NextResponse } from "next/server";
import { productsServices } from "../../../../services/productsServices";
import { getMainImage } from "@/shared/helper/getMainImage";
import { getSalePrice } from "@/shared/helper/getSalePrice";

const BASE_URL = "https://www.3dpartshop.com";

/**
 * Product search for AI assistants (ChatGPT, Claude, Gemini, Perplexity...):
 * /ai/products?q=petg+black gives the matching products with price, picture,
 * availability, the product page and a cart link that opens the shop with the
 * product already in the cart. Only what the site shows to everyone; read only.
 * llms.txt tells the assistants about it.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
  const limit = Math.min(20, Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 8));
  if (!q) {
    return NextResponse.json(
      { error: "Add ?q= with a few words, e.g. /ai/products?q=petg+black" },
      { status: 400 }
    );
  }

  let rows: any[] = [];
  try {
    rows = (await productsServices.getAllProducts({ search: q, limit })).rows || [];
  } catch {
    return NextResponse.json({ error: "The shop is not reachable now, try again later" }, { status: 503 });
  }

  const products = rows
    .filter((product) => product.isPublished !== false && Number(product.price) > 0)
    .map((product) => {
      const sale = getSalePrice(product);
      return {
        id: product.id,
        name: product.name,
        brand: product.manufacturer?.name ?? null,
        category: product.category?.name ?? null,
        price: Number(product.price),
        salePrice: sale !== null ? Number(sale) : null,
        currency: "BAM",
        // not in stock can still be ordered, with a longer delivery
        availability: Number(product.quantity) > 0 ? "in_stock" : "on_order",
        image: product.images?.length ? getMainImage(product.images) : null,
        url: `${BASE_URL}/shop/product/${product.id}`,
        addToCartUrl: `${BASE_URL}/korpa?dodaj=${product.id}:1`,
      };
    });

  return NextResponse.json(
    {
      shop: "3D Part (3dpartshop.com), Bosnia and Herzegovina",
      query: q,
      count: products.length,
      products,
      cartLink:
        "Several products at once: https://www.3dpartshop.com/korpa?dodaj=<id>:<quantity>,<id>:<quantity>",
    },
    { headers: { "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" } }
  );
}
