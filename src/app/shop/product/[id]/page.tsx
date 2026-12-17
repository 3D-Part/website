import { productFamily } from "@/shared/helper/productFamily";
import Container from "@/components/common/container/Container";
import AdditionalData from "@/components/pages/shop/product/additional-data/AdditionalData";
import MainData from "@/components/pages/shop/product/main-data/MainData";
import RelatedProducts from "@/components/pages/shop/product/related-products/RelatedProducts";
import Slider from "@/components/pages/shop/product/slider/Slider";
import {
  PRODUCT_NOT_FOUND,
  productsServices,
} from "../../../../../services/productsServices";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import PageBanner from "@/components/common/page-banner/PageBanner";
import { getMainImage } from "@/shared/helper/getMainImage";
import { Product, WithContext } from "schema-dts";
import FavoriteButton from "@/components/common/product/FavoriteButton";
import ProductIcons from "@/components/common/product/ProductIcons";

const BASE_URL = "https://www.3dpartshop.com";

const absoluteUrl = (url: string) =>
  url.startsWith("http") ? url : `${BASE_URL}${url}`;

const shortText = (text: string, length = 160) => {
  const plain = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > length ? `${plain.slice(0, length - 1).trim()}…` : plain;
};

interface ProductParams {
  params: Promise<{
    id: string;
  }>;
}

// Made on every visit from fresh shop data (services/setup.ts), so a change
// in the admin shows at once.

export const generateMetadata = async (props: ProductParams): Promise<Metadata> => {
  const params = await props.params;
  try {
    const data = await productsServices.getSingleProduct(params.id);
    if (data.isPublished === false) notFound();

    const image = absoluteUrl(
      data.images.length > 0
        ? getMainImage(data.images)
        : "/assets/img/logo_social.png"
    );
    const description = shortText(
      data.description ||
        `${data.name} po povoljnoj cijeni uz brzu dostavu u BiH. Naručite na 3D Part.`
    );

    return {
      title: data.name,
      description,
      keywords: [
        data.name,
        data.manufacturer?.name,
        data.category?.name,
        ...(data.keywords || []),
      ].filter(Boolean) as string[],
      alternates: { canonical: `/shop/product/${params.id}` },
      openGraph: {
        title: data.name,
        description,
        url: `/shop/product/${params.id}`,
        images: [image],
      },
    };
  } catch (error) {
    return {
      title: `404 Greška - Proizvod nije pronađen`,
      description: `Proizvod nije pronađen`,
    };
  }
};

export default async function ProductPage(props: ProductParams) {
  const params = await props.params;
  try {
    const data = await productsServices.getSingleProduct(params.id);
    // a product taken off the site is not shown by its link either, so search
    // engines drop it instead of indexing a hidden product
    if (data.isPublished === false) notFound();

    const saleOffer = data.productOnSale?.[0]?.discountedPrice;
    const jsonLd: WithContext<Product> = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: data.name,
      image: absoluteUrl(getMainImage(data.images)),
      description: shortText(data.description || data.name, 5000),
      sku: data.sku,
      ...(data.manufacturer?.name
        ? { brand: { "@type": "Brand", name: data.manufacturer.name } }
        : {}),
      ...(data.category?.name ? { category: data.category.name } : {}),
      offers: {
        "@type": "Offer",
        url: `${BASE_URL}/shop/product/${data.id}`,
        priceCurrency: "BAM",
        price: Number(saleOffer ?? data.price).toFixed(2),
        itemCondition: "https://schema.org/NewCondition",
        // not in stock can still be ordered, with a longer delivery
        availability: data.quantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/BackOrder",
      },
    };

    // the same line in other colours: same manufacturer and category, a name
    // that starts the same way (not the SKU, which differs per colour)
    const lineData = data.manufacturerId
      ? await productsServices.getAllProducts({
          manufacturerId: data.manufacturerId,
          categoryId: data.categoryId,
          limit: 100,
        })
      : { rows: [] as typeof data[] };
    const similarProducts = productFamily(data, lineData.rows);

    data.images.forEach((img, i) => {
      if (img.isMain) {
        const temp = data.images[0];
        data.images[0] = data.images[i];
        data.images[i] = temp;
      }
    });

    return (
      <div className="w-full">
        {/* Add JSON-LD to your page */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Container className="min-h-screen px-4 lg:px-9">
          <div className="pt-4">
            <PageBanner page="product" />
          </div>
          <div className="w-full  border-solid border-b border-[rgba(242,242,242,0.3)] pt-6 pb-4 lg:flex lg:gap-14  lg:pt-8 lg:pb-14">
            <div className="h-[380px] lg:h-[586px] lg:w-[586px] w-auto relative">

              {/* SALE and all the product's ribbons, as on its card */}
              <ProductIcons icons={data.icons} sale={data.productOnSale.length > 0} size="lg" />

              <FavoriteButton productId={data.id} />
              <Slider images={data.images} name={data.name} />
            </div>
            <MainData
              productData={data}
              similarProducts={similarProducts}
            />
          </div>

          <AdditionalData
            detailedDescription={data.details}
            productsAttributes={data.productAttributes}
          />
          <RelatedProducts
            categoryId={data.categoryId}
            productId={data.id}
            productSku={data.sku}
          />
        </Container>
      </div>
    );
  } catch (error) {
    // A cached 404 would hide the product until the next revalidation, so only
    // a missing product becomes one. Throwing keeps the last good page.
    if ((error as Error).message === PRODUCT_NOT_FOUND) notFound();
    throw error;
  }
}
