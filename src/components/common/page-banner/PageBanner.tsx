"use client";

import Link from "next/link";
import useSettingsApi from "@/redux/api/useSettingsApi";
import { imageToAmazonURl } from "@/shared/helper/imageToAmazonUrl";

export const PageBannerImage: React.FC<{ image: PageImage }> = ({ image }) => {
  const picture = (
    <picture>
      {image.mobile && (
        <source
          media="(max-width: 700px)"
          srcSet={imageToAmazonURl(image.mobile)}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageToAmazonURl(image.desktop)}
        alt={image.alt || ""}
        className={`block w-full object-cover min-[701px]:aspect-[8/3] ${
          image.mobile ? "aspect-[9/14]" : "aspect-[8/3]"
        }`}
      />
    </picture>
  );

  return image.link ? <Link href={image.link}>{picture}</Link> : picture;
};

export type PageImage = {
  id: string;
  page: string;
  desktop: string;
  mobile?: string;
  alt?: string;
  link?: string;
  active?: boolean;
};

// a page key as written: the address of a page comes URL encoded
// ("Elegoo%20Rapid%20PLA%2B"), the saved key as the slug is ("Elegoo Rapid PLA+")
const decoded = (key: string) => {
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
};

export const usePageImages = (rawPage: string): PageImage[] => {
  const { settings } = useSettingsApi();
  const images: PageImage[] = (settings?.settings as any)?.pageImages || [];
  const page = decoded(rawPage);
  return images.filter(
    (image) =>
      image.active &&
      image.desktop &&
      // "shop": every page of the shop, not the home page or the info pages
      (decoded(image.page) === page ||
        (image.page === "shop" && page !== "home" && !page.startsWith("info:")))
  );
};

const PageBanner: React.FC<{ page: string }> = ({ page }) => {
  const images = usePageImages(page);

  return (
    <>
      {images.map((image) => (
        <div key={image.id} className="w-full mb-4 overflow-hidden rounded-lg">
          <PageBannerImage image={image} />
        </div>
      ))}
    </>
  );
};

export default PageBanner;
