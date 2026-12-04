import { CouponType, CouponQueryParams } from "@/shared/types";
import API from "../helper/api";

const fetchCoupons = async (
  params?: CouponQueryParams
): Promise<{ count: number; rows: CouponType[] }> => {
  try {
    const response = await API.get<{ count: number; rows: CouponType[] }>(
      "shop/promotion-codes",
      {
        params,
      }
    );

    const data = response.rows.filter((x) => {
      if (new Date(x.endsAt) > new Date()) {
        return x;
      }
    });
    return { count: data.length, rows: data };
  } catch (error) {
    throw new Error("Failed to fetch coupons");
  }
};

/**
 * A code the customer typed: any running code of the shop, once per customer
 * (the API answers 400 with the reason when it cannot be used).
 */
const applyCoupon = (code: string) =>
  API.post<{ code: string }, CouponType>("shop/promotion-codes/apply", { code });

/** Saves a code the customer got to their account, for a later order. */
const claimCoupon = (code: string) =>
  API.post<{ code: string }, CouponType>("shop/promotion-codes/claim", { code });

export const couponsService = { fetchCoupons, applyCoupon, claimCoupon };
