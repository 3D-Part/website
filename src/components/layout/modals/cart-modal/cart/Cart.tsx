"use client";
import Heading2 from "@/components/common/text/heading/Heading2";
import Paragraph from "@/components/common/text/paragraph/Paragraph";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";

import { AnimatePresence, motion } from "framer-motion";
import CartProducts from "./CartProducts";
import {
  CartProductsType,
  changeCartModalVisible,
  changeCartProductsPrice,
  changePointsInCart,
  changePromoCodeInCart,
} from "@/redux/slices/cart/cartSlice";
import {
  cartLengthSelector,
  cartProductsSelector,
  discountSelector,
  pointsSelector,
  promoCodeSelectorAmount,
} from "@/redux/slices/cart/cartSelectors";
import Button from "@/components/common/button/Button";
import { changeIsGlobalLoading } from "@/redux/slices/ui/uiSlice";
import { couponsService } from "@/shared/services/couponsService";
import { CouponType } from "@/shared/types";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { MdClear } from "react-icons/md";
import { notify } from "@/components/common/toast/Toastify";
import { userService, UserType } from "@/shared/services/userService";
import { useSession } from "next-auth/react";
import FreeDeliveryProgress from "@/components/common/free-delivery-progress/FreeDeliveryBar";
import useSettingsApi from "@/redux/api/useSettingsApi";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Heading3 from "@/components/common/text/heading/Heading3";
import Heading4 from "@/components/common/text/heading/Heading4";
import { addProductWithAmount } from "@/redux/slices/cart/cartSlice";
import Heading6 from "@/components/common/text/heading/Heading6";
import { CartIcon } from "@/components/common/product/Product";
import { getSalePrice } from "@/shared/helper/getSalePrice";
import { useFreshCartPrices } from "@/shared/hooks/useFreshCartPrices";
import { cartModalVisibleSelector, courierIdSelector } from "@/redux/slices/cart/cartSelectors";
import { Delivery, deliveryFor, freeLimitFor, readDelivery } from "@/shared/helper/delivery";
import { tierLinePrice, useTierDiscounts } from "@/shared/hooks/useTierDiscounts";

// Same rule as the API: the products price after sale and tier prices, and the
// price of the picked courier from Settings -> Delivery, 0 when free delivery
// is on and the products reach its limit. Discounts never apply to the delivery.
const calculatePriceAndPost = (
  cart: CartProductsType[],
  delivery: Delivery,
  // the tier percent of each product, by id
  tierDiscounts: Record<string, number> = {},
  // the courier picked at the checkout, else the first one
  courierId: string | null = null
) => {
  let price = 0;

  cart.forEach((x) => {
    price =
      price +
      x.amount *
      // same rule as the API: the better of the sale price and the tier price
      tierLinePrice(
        Number(x.productData.price),
        x.productData.salePrice ? Number(x.productData.salePrice) : null,
        tierDiscounts[x.idProduct] ?? 0
      );
  });

  const shipping = deliveryFor(delivery, price, courierId);
  const post = cart.length > 0 ? shipping.price : 0;

  return { price, post, shipping };
};

const Cart = () => {
  const [userData, setUserData] = useState<UserType>();
  const points = useAppSelector(pointsSelector);
  const cartLength = useAppSelector(cartLengthSelector);
  const cart = useAppSelector(cartProductsSelector);
  const promoCode = useAppSelector(promoCodeSelectorAmount);
  const limitedPromoCode = ((promoCode as any)?.categoryIds?.length ?? 0) > 0;
  const discount = useAppSelector(discountSelector);
  // today's prices and sales for what is in the cart, each time it opens
  const cartOpen = useAppSelector(cartModalVisibleSelector);
  useFreshCartPrices(cartOpen);
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const submitting = useAppSelector((state) => state.uiSlice.isCheckoutSubmitting);

  const router = useRouter();

  const { settings } = useSettingsApi();
  const [recommended, setRecommended] = useState<any[] | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // the discount of the customer's tier on each product, as the API works it
  // out: a tier limited to some categories gives only on those
  const tierDiscounts = useTierDiscounts(
    userData?.tierInfo,
    cart.map((item) => item.idProduct)
  );
  const delivery = readDelivery(settings.settings.delivery);
  const courierId = useAppSelector(courierIdSelector);
  const { price, post, shipping } = calculatePriceAndPost(
    cart,
    delivery,
    tierDiscounts,
    courierId
  );
  // the courier picker of the checkout needs it to say whether delivery is free
  useEffect(() => {
    dispatch(changeCartProductsPrice(price));
  }, [price, dispatch]);
  // Same as the API: promo code and customer discount come off the products
  // together, and the delivery is added after them.
  // A code for some categories only is worked out by the API on the order
  // (only those products get it), so the cart does not take it off the
  // whole total; the note under the sum says so.
  const promoPercent =
    promoCode && !limitedPromoCode ? Number(promoCode.discountPercentage) || 0 : 0;
  const total =
    price * (1 - (promoPercent + (Number(discount) || 0)) / 100) + post;
  const { status } = useSession();
  // the customer's saved, unused codes, to pick one at the checkout
  const [ownCodes, setOwnCodes] = useState<CouponType[]>([]);
  useEffect(() => {
    if (status !== "authenticated" || pathname !== "/shop/checkout") return;
    couponsService
      .fetchCoupons()
      .then((res) =>
        setOwnCodes(
          res.rows.filter(
            (row) =>
              new Date(row.startsAt) <= new Date() &&
              (row.userPromotionCode ?? []).some((own) => !own.isRedeemed)
          )
        )
      )
      .catch(() => setOwnCodes([]));
  }, [status, pathname]);

  // the code typed in the Promo kod field: any running code of the shop, once
  // per customer and one per order, for a logged in customer
  const fetchCouponsAndAddDiscount = async (typed: string) => {
    const code = typed.trim();
    if (!code) {
      return;
    }
    if (status !== "authenticated") {
      notify("Prijavite se na svoj nalog da biste iskoristili promo kod.", { type: "info", toastId: 25253 });
      return;
    }
    try {
      dispatch(changeIsGlobalLoading(true));
      const coupon = await couponsService.applyCoupon(code);
      dispatch(changePromoCodeInCart(coupon));
      if (inputRef.current) inputRef.current.value = coupon.code;
    } catch (error: any) {
      const reason = error?.response?.data?.errors?.[0]?.message;
      const message = typeof reason === "string" && reason ? reason : "Kod nije validan";
      // one toast per reason: a new reason is not hidden behind the last one
      notify(message, { type: "error", toastId: `promo-${message}` });
    }
    dispatch(changeIsGlobalLoading(false));
  };

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const data = await userService.getUserProfile();

        if (!data) {
          return;
        }


        setUserData(data);

      } catch (error: any) {
        console.error("Error fetching user profile:", error);
      }
    };

    if (status === 'authenticated') {

      fetchUserProfile();
    }
  }, [status]);

  // fetch shopping cart recommended products
  useEffect(() => {
    const fetchRecommended = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}shop/products/shopping-cart-recommended`,
          { method: "GET", headers: { accept: "application/json" } }
        );
        if (!res.ok) return;
        const data = await res.json();
        setRecommended(data.rows || []);
      } catch (err) {
        console.error("Failed to load recommended products", err);
      }
    };

    fetchRecommended();
  }, []);

  const minusPoints = () => {
    if (points <= 0) return;

    dispatch(changePointsInCart(points - 1));
  };

  const plusPoints = () => {
    if (!userData) return;
    if (!userData.availablePoints) return;
    if (points >= userData!.availablePoints) return;


    if (total - (points + 1 * 10) <= 0) return;

    dispatch(changePointsInCart(points + 1));
  };



  return (
    <motion.div className="flex flex-col w-full h-full px-4 py-2 overflow-y-auto cursor-default lg:px-8 lg:py-4 bg-neutral-800">
      {/* <Heading4>Korpa</Heading4> */}
      <div className="lg:mt-2 mt-1 bg-neutral-600 w-min px-2 py-1 rounded-[77px]">
        <Paragraph
          size="XS"
          weight="Regular"
          className="whitespace-nowrap"
        >{`${cartLength} ${cartLength === 1 ? "Proizvod" : "Proizvoda"
          } u korpi`}</Paragraph>
      </div>

      {/* <div className="overflow-y-auto px-2"> */}
      {/* CART ITEMS */}
      <div className="flex-1 my-2 overflow-x-hidden overflow-y-auto  lg:my-4">
        <AnimatePresence>
          {cart.map((product) => {
            return <CartProducts
                product={product}
                key={product.idProduct}
                tierDiscount={tierDiscounts[product.idProduct] ?? 0}
                tierName={userData?.tierInfo?.name ?? null}
              />;
          })}
          {recommended && recommended.length > 0 && (
            <div className="mt-3">
              <Heading6>Preporučujemo</Heading6>
              <div className="mt-2 overflow-x-auto horizontal-thin-scroll">
                <div className="flex gap-3 w-max py-2">
                  {recommended.map((p) => (
                    <div
                      key={p.id}
                      className="w-[110px] bg-neutral-900 rounded-lg flex-shrink-0 cursor-pointer"
                      onClick={() => {
                        router.push(`/shop/product/${p.id}`);
                        dispatch(changeCartModalVisible(false));
                      }}
                    >
                      <div className="product-card-image-wrapper">
                        {p.images && p.images[0] ? (
                          <img src={`https://bucket3dpart.s3.eu-central-1.amazonaws.com/${p.images[0].imageId}`} alt={p.name} className="w-full" />
                        ) : (
                          <div className="w-full h-full bg-neutral-700" />
                        )}
                        <div className="product-card-gradient">
                          <div className="product-card-footer">
                            <div className="product-card-name truncate w-[100px]">{p.name}</div>
                            <div className="product-card-price">{Number(getSalePrice(p) ?? p.price).toFixed(2)} KM</div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-2 flex justify-center items-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dispatch(
                              addProductWithAmount({
                                amount: 1,
                                productId: p.id,
                                productData: {
                                  image: p.images && p.images[0] ? `https://bucket3dpart.s3.eu-central-1.amazonaws.com/${p.images[0].imageId}` : "/assets/img/no-image.svg",
                                  weight: p.weight || "0",
                                  price: p.price,
                                  quantity: Number(p.quantity) || 0,
                                  name: p.name,
                                  salePrice: getSalePrice(p),
                                  isBackorder: p.isBackorder,
                                },
                                shouldNotify: false,
                              })
                            );
                          }}
                          className="mb-2 mx-2 w-full px-4 text-xs bg-primary-500 hover:bg-primary-600 text-white rounded-md py-2 flex justify-center items-center transition-colors gap-2"
                        >
                          <div className="items-center flex">
                            +<svg
                              viewBox="0 0 14 14"
                              fill="white"
                              xmlns="http://www.w3.org/2000/svg"
                              aria-hidden="true"
                              className="w-3 h-auto"
                            >
                              <path
                                d="M13.4513 2.59837C13.2951 2.41084 13.0994 2.26001 12.8783 2.1566C12.6572 2.0532 12.416 1.99974 12.1719 2.00004H3.18967L3.16634 1.80504C3.11859 1.39972 2.92378 1.026 2.61884 0.754751C2.31389 0.483498 1.92002 0.333564 1.5119 0.333374H1.38856C1.24122 0.333374 1.09991 0.391906 0.995726 0.496092C0.891539 0.600279 0.833008 0.741587 0.833008 0.88893C0.833008 1.03627 0.891539 1.17758 0.995726 1.28177C1.09991 1.38595 1.24122 1.44449 1.38856 1.44449H1.5119C1.64797 1.4445 1.77931 1.49446 1.88099 1.58488C1.98268 1.6753 2.04764 1.7999 2.06356 1.93504L2.82801 8.43504C2.90737 9.11103 3.23216 9.73436 3.74073 10.1867C4.24931 10.6391 4.90626 10.8889 5.5869 10.8889H11.3886C11.5359 10.8889 11.6772 10.8304 11.7814 10.7262C11.8856 10.622 11.9441 10.4807 11.9441 10.3334C11.9441 10.186 11.8856 10.0447 11.7814 9.94054C11.6772 9.83635 11.5359 9.77782 11.3886 9.77782H5.5869C5.24304 9.77685 4.9079 9.66955 4.62742 9.47063C4.34694 9.27171 4.13485 8.9909 4.02023 8.66671H10.6425C11.2937 8.66675 11.9243 8.43795 12.424 8.02028C12.9237 7.60262 13.2608 7.02265 13.3763 6.38171L13.8125 3.96282C13.856 3.72282 13.8462 3.47619 13.7838 3.24039C13.7214 3.0046 13.6079 2.78542 13.4513 2.59837Z"
                                fill="white"
                              />

                              <circle cx="4.72" cy="12.56" r="1.11" fill="white" />
                              <circle cx="10.28" cy="12.56" r="1.11" fill="white" />
                            </svg>

                          </div>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* --------------- */}
      <div className="h-[1px] bg-neutral-500"></div>

      {/* Recommended products (horizontal scroll) */}

      {/* PROMO CODE */}
      {pathname === "/shop/checkout" && <div className="flex items-center gap-5 mt-3 mb-1">
        <div className="relative flex w-full">
          <input
            type="text"
            placeholder={"Promo kod"}
            className={`w-full h-10 px-4 py-3 rounded-lg border border-primary-500 disabled:cursor-not-allowed bg-transparent disabled:text-neutral-400 ${promoCode ? "!border-success-500" : ""
              }`}
            required
            defaultValue={promoCode?.code}
            ref={inputRef}
            // Enter applies the code (and never sends the order around it)
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              fetchCouponsAndAddDiscount(e.currentTarget.value || "");
            }}
          />
          {promoCode && (
            <MdClear
              className=" text-neutral-200 min-w-[20px] min-h-[20px] cursor-pointer absolute top-[10px] right-4"
              onClick={() => {
                dispatch(changePromoCodeInCart(null));
              }}
            />
          )}

        </div>
        <Button
          onClick={() => {
            fetchCouponsAndAddDiscount(inputRef.current?.value || "");
          }}
          size="M"
          type="secondary"
          className="w-[100px] h-10"
        >
          Uracunaj
        </Button>
      </div>}
      {pathname === "/shop/checkout" && ownCodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="text-xs text-neutral-400">Vaši kodovi:</span>
          {ownCodes.map((own) => (
            <button
              key={own.id}
              type="button"
              onClick={() => fetchCouponsAndAddDiscount(own.code)}
              className={`px-2 py-1 text-xs font-semibold rounded border transition-colors ${promoCode?.code === own.code
                ? "border-success-500 text-success-500"
                : "border-primary-500 text-white hover:bg-[rgba(59,130,246,0.3)]"
                }`}
            >
              {own.code} −{Number(own.discountPercentage)}%
            </button>
          ))}
        </div>
      )}

      {/* FREE DELIVERY */}
      {/* the limit of the picked (else the first) courier, or the shop's */}
      {pathname !== "/shop/checkout" && freeLimitFor(delivery, shipping.courier) > 0 && shipping.fullPrice > 0 && (
        <FreeDeliveryProgress currentAmount={price} freeDeliveryThreshold={freeLimitFor(delivery, shipping.courier)} />
      )}

      {/* PRICE DATA */}
      {status === 'authenticated' && <div className="flex items-center justify-between mt-2">
        <Paragraph size="M" weight="Regular" className="text-neutral-200">
          Poeni {`(Dostupno: ${userData?.availablePoints || 0})`}
        </Paragraph>
        <div className="flex gap-2 justify-center items-center">
          <button disabled={userData?.availablePoints === 0 || points === 0} onClick={minusPoints} className=" cursor-pointer py-2 px-4 md:py-2 md:px-4 transition-all bg-[rgba(59,130,246,0.2)] text-white border border-primary-500 active:border-primary-400 active:bg-primary-500 xl:hover:border-primary-400 xl:hover:bg-[rgba(59,130,246,0.5)] disabled:border-primary-400 disabled:bg-[rgba(100,100,100,0.3)] disabled:text-primary-400  rounded-lg flex justify-center items-center">-</button>
          <div className="px-4 md:px-6 text-[18px] font-bold">{points}</div>
          <button disabled={Number(points) === Number(userData?.availablePoints)} onClick={plusPoints} className=" cursor-pointer py-2 px-4 md:py-2 md:px-4 transition-all bg-[rgba(59,130,246,0.2)] text-white border border-primary-500 active:border-primary-400 active:bg-primary-500 xl:hover:border-primary-400 xl:hover:bg-[rgba(59,130,246,0.5)]  disabled:border-primary-400 disabled:bg-[rgba(100,100,100,0.3)] disabled:text-primary-400  rounded-lg flex justify-center items-center">+</button>

        </div>
      </div>}

      <div className="flex items-center justify-between mt-2">
        <Paragraph size="M" weight="Regular" className="text-neutral-200">
          Zbir{" "}
        </Paragraph>
        <div className="flex gap-2">
          <p
            className={`text-white text-[18px] font-exo2 font-semibold ${promoCode ? "line-through !text-neutral-300 !font-light" : ""
              }`}
          >{`${price.toFixed(2)} KM 
          `}</p>
          {limitedPromoCode && (
            <p className="text-xs text-neutral-300">Kod važi za odabrane kategorije, konačna cijena je na potvrdi narudžbe.</p>
          )}
          {promoCode && !limitedPromoCode && (
            <p className=" text-[18px] font-exo2 font-semibold text-success-500">{`${(
              price -
              price * (Number(promoCode.discountPercentage) / 100)
            ).toFixed(2)} KM`}</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 mb-2 mt-1">
        <Paragraph size="M" weight="Regular" className="text-neutral-200 min-w-0">
          Dostava
          {shipping.courier ? (
            <span className="text-neutral-400 text-sm"> ({shipping.courier.name})</span>
          ) : null}
        </Paragraph>
        {cart.length > 0 && shipping.courier && shipping.fullPrice === 0 ? (
          <p className="text-success-500 text-[18px] font-exo2 font-semibold whitespace-nowrap">Besplatno</p>
        ) : cart.length > 0 && shipping.free ? (
          <p className="flex items-baseline gap-2 whitespace-nowrap font-exo2 font-semibold">
            <span className="text-neutral-400 text-sm line-through">{`${shipping.fullPrice.toFixed(2)} KM`}</span>
            <span className="text-success-500 text-[18px]">Besplatno</span>
          </p>
        ) : (
          <p className="text-white text-[18px] font-exo2 font-semibold whitespace-nowrap">{`${post.toFixed(2)} KM`}</p>
        )}
      </div>

      {status === 'authenticated' && userData?.discount ? <div className="flex items-center justify-between my-3">
        <Paragraph size="M" weight="Regular" className="text-neutral-200">
          Popust{" "}
        </Paragraph>
        <p className="text-white text-[18px] font-exo2 font-semibold">{discount}%</p>
      </div> : null}
      {/* </div> */}


      <div className="h-[1px] bg-neutral-500"></div>

      <div className="flex items-center justify-between my-2">
        <p className="text-white text-[20px] font-semibold">UKUPNO </p>
        <p className="text-success-500 text-[28px] font-exo2 font-semibold">{`${(total - points).toFixed(2)} KM`}</p>
      </div>

      {pathname === "/shop/checkout" ? (
        // on the checkout the order is sent from here, under the total
        <button
          type="submit"
          form="checkout-form"
          disabled={submitting || cartLength === 0}
          className={`w-full h-12 text-base font-bold rounded-lg text-white ${
            submitting || cartLength === 0
              ? "cursor-not-allowed bg-neutral-500"
              : "cursor-pointer bg-primary-500 hover:bg-primary-600"
          }`}
        >
          Završi kupovinu
        </button>
      ) : (
      <div className="flex items-center gap-3   bg-neutral-800">
        <Button
          onClick={() => {
            dispatch(changeCartModalVisible(false));
          }}
          type="secondary"
          size="M"
          className="w-1/2 !p-2.5"
        >
          <Paragraph size="S" weight="Bold">
            Nastavi kupovinu
          </Paragraph>
        </Button>
        <Link
          href={"/shop/checkout"}
          onClick={() => {
            router.push("/shop/checkout");
            dispatch(changeCartModalVisible(false));
          }}
          className="w-1/2 "
          prefetch
        >
          <Button
            onClick={() => {
              router.push("/shop/checkout");
              dispatch(changeCartModalVisible(false));
            }}
            type="primary"
            size="M"
            className="w-full !p-2.5"
          >
            <Paragraph size="S" weight="Bold">
              Kupi
            </Paragraph>
          </Button>
        </Link>
      </div>
      )}
    </motion.div>
  );
};

export default Cart;
