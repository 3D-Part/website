"use client";

import Products from "@/components/common/products/Products";
import Heading2 from "@/components/common/text/heading/Heading2";
import Paragraph from "@/components/common/text/paragraph/Paragraph";
import Container from "@/components/common/container/Container";
import Button from "@/components/common/button/Button";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchHomeSections, fetchSectionProducts } from "@/shared/helper/homeSections";

type Shown = { id: string; title: string; products: any[] };

/** The admin's own product sliders (Settings → Home sections), under the sales. */
const HomeSections = () => {
  const [sections, setSections] = useState<Shown[]>([]);
  const navigate = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchHomeSections();
        const shown = await Promise.all(
          list.map(async (section) => ({
            id: section.id,
            title: section.title,
            products: await fetchSectionProducts(section.productIds).catch(() => []),
          }))
        );
        setSections(shown.filter((section) => section.products.length > 0));
      } catch {
        setSections([]);
      }
    })();
  }, []);

  if (!sections.length) return null;

  return (
    <>
      {sections.map((section) => {
        const href = `/shop/all?section=${encodeURIComponent(section.id)}`;
        return (
          <Container key={section.id} className="w-full mb-[60px] lg:mb-24 lg:px-9">
            <Products
              products={section.products.slice(0, 15)}
              className="mt-3 w-full"
              firstChildClass="w-full"
              animationVariants={{ initial: { opacity: 0, scale: 0.7, x: -30 }, animate: { opacity: 1, scale: 1, x: 0 } }}
              extraSlide={
                section.products.length > 15 ? (
                  <div className="ml-4 lg:ml-0">
                    <Link href={href} prefetch>
                      <div className="cursor-pointer bg-neutral-800 p-[10px] rounded-xl w-[160px] h-[320px] sm:w-[220px] sm:h-[418px]">
                        <div className="w-full h-full rounded-xl bg-primary-600 hover:bg-primary-500 transition-colors flex items-center justify-center text-center px-4">
                          <div className="flex flex-col items-center gap-2">
                            <Heading2 className="text-white text-lg sm:text-2xl">Pogledaj sve</Heading2>
                            <Paragraph size="S" weight="Regular" className="text-white/90">
                              {section.products.length} proizvoda
                            </Paragraph>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>
                ) : undefined
              }
            >
              <div className="flex flex-col w-full px-4 lg:px-0">
                <div className="flex items-center justify-between w-full">
                  <Link href={href}>
                    <Heading2 className="hover:text-white/70 transition-colors text-xl sm:text-2xl">
                      {section.title} <span className="text-primary-500">({section.products.length})</span>
                    </Heading2>
                  </Link>
                  <Button text="Pogledaj sve" size="M" type="secondary" onClick={() => navigate.push(href)} />
                </div>
              </div>
            </Products>
          </Container>
        );
      })}
    </>
  );
};

export default HomeSections;
