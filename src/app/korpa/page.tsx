"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import Container from "@/components/common/container/Container";
import Spinner from "@/components/common/spinner/Spinner";
import { notify } from "@/components/common/toast/Toastify";
import { useAppDispatch } from "@/redux/hooks";
import { changeCartModalVisible, putProductsInCart } from "@/redux/slices/cart/cartSlice";
import { parseCartLink } from "@/shared/helper/cartLink";
import { getMainImage } from "@/shared/helper/getMainImage";
import { getSalePrice } from "@/shared/helper/getSalePrice";

/**
 * The cart link: /korpa?dodaj=<id>:<amount>,... puts the products in the cart
 * and opens the shop with the cart shown. Products the shop does not have (or
 * no longer publishes) are left out; products that are not in stock go in,
 * they can be ordered with a longer delivery, as on the product page.
 */
const CartLink = () => {
  const params = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const done = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const items = parseCartLink(params.get("dodaj") ?? params.get("add"));
    if (!items.length) {
      setFailed(true);
      return;
    }
    const query = new URLSearchParams({
      limit: "100",
      "filters[id][in]": items.map((item) => item.productId).join(","),
    }).toString();
    fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}shop/products?${query}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const rows: any[] = Array.isArray(data?.rows) ? data.rows : [];
        const found = items
          .map((item) => ({ item, product: rows.find((row) => row.id === item.productId) }))
          .filter(({ product }) => product && product.isPublished !== false);
        if (!found.length) {
          setFailed(true);
          return;
        }
        dispatch(
          putProductsInCart(
            found.map(({ item, product }) => ({
              productId: product.id,
              amount: item.amount,
              productData: {
                image: getMainImage(product.images || []),
                weight: product.weight,
                price: String(product.price),
                quantity: Number(product.quantity) || 0,
                name: product.name,
                salePrice: getSalePrice(product),
                isBackorder: !!product.isBackorder,
              },
            }))
          )
        );
        const missing = items.length - found.length;
        notify(
          missing
            ? `Dodano u korpu: ${found.length}. ${missing} artikal${missing === 1 ? "" : "a"} više nije dostupno.`
            : "Artikli su u korpi",
          { type: missing ? "warning" : "success" }
        );
        router.replace("/");
        dispatch(changeCartModalVisible(true));
      })
      .catch(() => setFailed(true));
  }, [params, router, dispatch]);

  if (failed) {
    return (
      <Container className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-lg font-semibold">Ovaj link za korpu nije ispravan ili artikli više nisu dostupni.</p>
        <Link href="/shop/all" className="underline text-primary-400">
          Pogledajte sve artikle
        </Link>
      </Container>
    );
  }
  return (
    <Container className="flex flex-col items-center gap-4 py-24">
      <Spinner />
      <p>Dodajemo artikle u korpu…</p>
    </Container>
  );
};

const CartLinkPage = () => (
  <Suspense fallback={null}>
    <CartLink />
  </Suspense>
);

export default CartLinkPage;
