"use client";
import React, { useEffect, useState, useCallback, useRef } from "react";
// import Heading2 from "@/components/common/text/heading/Heading2";
import FilterHeader from "../common/FilterHeader";

import { useParams, useSearchParams } from "next/navigation";
import Spinner from "@/components/common/spinner/Spinner";
import { ProductPaginatedInterface, productsServices } from "../../../../../services/productsServices";
import { saleService } from "@/shared/services/saleService";
import { fetchGroup, fetchSectionProducts } from "@/shared/helper/homeSections";
// import Filters from "../common/filters/Filters";
import FiltersSidebar from "../common/filters/FiltersSidebar";
import { useScrollToListOnChange } from "../common/scrollToList";
import ProductGrid from "../common/product-grid/ProductGrid";
import useUiApi from "@/redux/api/useUiApi";
import { useListingMemory, useRestoredListing } from "../common/listingMemory";
import Filters from "../common/filters/Filters";

const SaleProducts = ({ sectionId }: { sectionId?: string } = {}) => {
    const initCount = 30;
    const searchParams = useSearchParams();

    const restored = useRestoredListing();

    const [priceMin, setPriceMin] = useState<number | null>(restored?.priceMin ?? null);
    const [priceMax, setPriceMax] = useState<number | null>(restored?.priceMax ?? null);
    const [field, setField] = useState<"name" | "price" | null>(restored?.field ?? null);
    const [order, setOrder] = useState<"ASC" | "DESC" | null>(restored?.order ?? null);
    const [filterByProductAttributes, setFilterByProductAttributes] = useState<string | undefined>(restored?.filterByProductAttributes);
    const [search, setSearch] = useState<string | null>(searchParams.get("search"));

    const [isLoading, setIsLoading] = useState(false);
    const [data, setData] = useState<ProductPaginatedInterface>(restored?.data ?? {
        count: 0,
        rows: [],
    });

    const [offset, setOffset] = useState(restored?.offset ?? 0);
    const [hasMore, setHasMore] = useState(restored?.hasMore ?? true);

    const isRestoredView = useListingMemory(
        restored,
        { priceMin, priceMax, field, order, filterByProductAttributes, data, offset, hasMore },
        isLoading
    );

  // a new filter or sort: the list from its top, not the page's top
  const listRef = useScrollToListOnChange(
    JSON.stringify([priceMin, priceMax, field, order, filterByProductAttributes]),
    isLoading,
    isRestoredView
  );

    const params = useParams();
    const manufacturerId = searchParams.get("manufacturerId");
    const saleQuery = searchParams.get("sale");
    // a home section of the admin: only its products, in its order
    const sectionQuery = sectionId ?? searchParams.get("section");
    const [sectionTitle, setSectionTitle] = useState<string | null>(null);
    const sectionProducts = useRef<{ id: string; rows: any[] } | null>(null);
    const { toggleFilteringSidebar } = useUiApi();

    // Close sidebar on page load
    useEffect(() => {
        toggleFilteringSidebar(false);
    }, []);

    // Cooldown flag between scroll fetches
    const canLoadRef = useRef(true);

    const fetchProducts = useCallback(
        async (append = false) => {
            if (append && !hasMore) return;


            setIsLoading(true);
            if (sectionQuery) {
                try {
                    if (sectionProducts.current?.id !== sectionQuery) {
                        const section = await fetchGroup(sectionQuery);
                        setSectionTitle(section?.title ?? null);
                        sectionProducts.current = {
                            id: sectionQuery,
                            rows: section ? await fetchSectionProducts(section.productIds) : [],
                        };
                    }
                    const all = sectionProducts.current.rows;
                    const end = offset + initCount;
                    const pageRows = all.slice(offset, end);
                    setData((prev) => ({
                        count: all.length,
                        rows: append ? [...prev.rows, ...pageRows] : pageRows,
                    }));
                    setHasMore(end < all.length);
                } catch {
                    setData({ count: 0, rows: [] });
                    setHasMore(false);
                } finally {
                    setIsLoading(false);
                }
                return;
            }
            // If sale query param is present and true, fetch sale products instead
            if (saleQuery) {
                try {
                    // const dataSale = await saleService.fetchActiveSale();
                    // if (!dataSale?.id) {
                    //     // no active sale, set empty
                    //     setData({ count: 0, rows: [] });
                    //     setHasMore(false);
                    //     setIsLoading(false);
                    //     return;
                    // }

                    const saleData = await saleService.fetchActiveSaleProducts({ saleId: saleQuery });

                    const start = offset;
                    const end = offset + initCount;
                    const pageRows = saleData.rows.slice(start, end);

                    const mapped = pageRows.map((prod: any) => ({
                        salePrice: prod.discountedPrice,
                        ...prod.product,
                    }));

                    setData((prev) => ({
                        count: saleData.count,
                        rows: append ? [...prev.rows, ...mapped] : mapped,
                    }));

                    setHasMore(end < saleData.count);
                } catch (err) {
                    setData({ count: 0, rows: [] });
                    setHasMore(false);
                } finally {
                    setIsLoading(false);
                }

                return;
            }
            const res = await productsServices.getAllProducts({
                filterByProductAttributes,
                price: { gt: priceMin, lt: priceMax },
                field,
                search,
                order,
                manufacturerId,
                offset,
                limit: initCount,
            });

            res.rows.forEach((a) => {
                if (a.productOnSale.length) {
                    a.salePrice = a.productOnSale[0].discountedPrice;
                }
            });

            setData((prev) => ({
                count: res.count,
                rows: append ? [...prev.rows, ...res.rows] : res.rows,
            }));

            setHasMore(offset < res.count);
            setIsLoading(false);
        },
        [priceMin, priceMax, field, order, manufacturerId, offset, hasMore, filterByProductAttributes, saleQuery, sectionQuery, search]
    );

    // Initial + filters/sorting load
    useEffect(() => {
        if (isRestoredView) return;

        setOffset(0);
        setHasMore(true);
    }, [priceMin, priceMax, field, order, manufacturerId, params.slug, filterByProductAttributes, sectionQuery]);

    // Fetch products when offset is 0 (initial load or after filter change)
    useEffect(() => {
        if (offset === 0 && !isRestoredView) {
            fetchProducts(false);
        }
    }, [offset, fetchProducts]);

    // Infinite scroll listener
    useEffect(() => {
        let cooldownTimer: NodeJS.Timeout | null = null;

        const handleScroll = () => {
            if (!canLoadRef.current || isLoading || !hasMore) return;

            const footerHeight =
                document.getElementsByTagName("footer")[0]?.clientHeight || 0;

            if (
                window.innerHeight + document.documentElement.scrollTop + 50 >=
                document.documentElement.scrollHeight - footerHeight
            ) {
                canLoadRef.current = false; // prevent multiple triggers until cooldown ends
                setOffset((prev) => prev + initCount);
            }
        };

        window.addEventListener("scroll", handleScroll);

        return () => {
            window.removeEventListener("scroll", handleScroll);
            if (cooldownTimer) clearTimeout(cooldownTimer);
        };
    }, [isLoading, hasMore]);

    // Fetch more when offset changes
    useEffect(() => {
        if (offset !== 0 && !isRestoredView) {
            fetchProducts(true);
        }
    }, [offset]);

    // Cooldown after fetch finishes
    useEffect(() => {
        let cooldownTimer: NodeJS.Timeout | null = null;
        if (!isLoading) {
            cooldownTimer = setTimeout(() => {
                canLoadRef.current = true;
            }, 20); // 2s cooldown
        }
        return () => {
            if (cooldownTimer) clearTimeout(cooldownTimer);
        };
    }, [isLoading]);

    return (
        <>
            {/* <Filters
                priceMin={priceMin}
                priceMax={priceMax}
                setPriceMax={setPriceMax}
                setPriceMin={setPriceMin}
                field={field}
                order={order}
                filterByProductAttributes={filterByProductAttributes}
                setFilterByProductAttributes={setFilterByProductAttributes}
                setField={setField}
                setOrder={setOrder}
                isLoading={isLoading}
            /> */}

            {/* from lg the filters and sorting stay docked on the left while the list scrolls */}
            <div className="lg:flex lg:items-start lg:gap-6 xl:gap-8">
                <FiltersSidebar
                    docked
                    priceMin={priceMin}
                    priceMax={priceMax}
                    setPriceMax={setPriceMax}
                    setPriceMin={setPriceMin}
                    field={field}
                    order={order}
                    filterByProductAttributes={filterByProductAttributes}
                    setFilterByProductAttributes={setFilterByProductAttributes}
                    setField={setField}
                    setOrder={setOrder}
                />

                <div ref={listRef} className="flex-1 min-w-0">
                    <FilterHeader docked sort={{ field, order, setField, setOrder }} title={sectionQuery ? sectionTitle || "Proizvodi" : saleQuery ? "Proizvodi na akciji" : "Proizvodi"} count={data.count} />

                    <ProductGrid productList={data.rows} />
                    {isLoading && <Spinner />}
                </div>
            </div>
        </>
    );
};

export default SaleProducts;
