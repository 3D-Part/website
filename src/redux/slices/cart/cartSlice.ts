import { notify } from "@/components/common/toast/Toastify";
import { createSlice } from "@reduxjs/toolkit";
import { SuccessfulOrderType } from "../../../../services/orderServices";
import { LocalStorageHelper } from "@/shared/helper/LocalStorageHelper";
import {
  getCartProducts,
  saveCartProducts,
} from "@/shared/helper/cartProducts";
import { CouponType } from "@/shared/types";

export type ProductDataType = {
  image: string;
  weight: string;
  price: string;
  quantity: number;
  name: string;
  salePrice?: string | null;
  // made to order: can be ordered above the stock level
  isBackorder?: boolean;
};

export type CartProductsType = {
  idProduct: string;
  amount: number;
  productData: ProductDataType;
};

type CartState = {
  cartProducts: CartProductsType[];
  cartModalVisible: boolean;
  successfulOrder: SuccessfulOrderType | null;
  promoCode: null | CouponType;
  discount: number
  points: number
  // the courier picked at the checkout (Settings → Delivery), null: the first
  courierId: string | null
  // the products price the cart shows (sale and tier prices), for the delivery
  productsPrice: number
};

const cartProducts = getCartProducts();

// The cart lives in localStorage and is shared by every open tab of the shop.
// Each change starts from what is stored now, so a tab never writes back its
// own old copy over products added in another tab.
const latest = (state: CartState) => {
  if (typeof window !== "undefined") state.cartProducts = getCartProducts();
};

const initialState = {
  cartProducts: cartProducts || [],
  cartModalVisible: false,
  successfulOrder: null,
  promoCode: null,
  discount: 0,
  points: 0,
  courierId: null,
  productsPrice: 0,
} as CartState;

export const cart = createSlice({
  name: "cart",
  initialState,
  reducers: {
    changePointsInCart: (state, action) => {
      state.points = action.payload
    },
    // after an order: an empty cart (initialState holds the cart of the page load)
    resetCart: () => ({ ...initialState, cartProducts: [] }),
    // another tab changed the cart: show what is stored now
    syncCartFromStorage: (state, action: { payload: CartProductsType[] }) => {
      state.cartProducts = action.payload;
    },
    // the prices, sale prices and stock as the shop has them now; a cart can be
    // days old and must never show a price that no longer (or not yet) applies
    refreshCartProducts: (
      state,
      action: { payload: Record<string, Partial<ProductDataType>> }
    ) => {
      let changed = false;
      state.cartProducts.forEach((item) => {
        const fresh = action.payload[item.idProduct];
        if (!fresh) return;
        (Object.keys(fresh) as (keyof ProductDataType)[]).forEach((key) => {
          if (fresh[key] !== undefined && item.productData[key] !== fresh[key]) {
            (item.productData as any)[key] = fresh[key];
            changed = true;
          }
        });
      });
      if (changed) saveCartProducts(state.cartProducts);
    },
    addProductWithAmount: (
      state,
      action: {
        payload: {
          productId: string;
          amount: number;
          productData: ProductDataType;
          shouldNotify: boolean;
        };
        type: any;
      }
    ) => {
      const { productId, amount, productData, shouldNotify } = action.payload;
      latest(state);
      const productIndex = state.cartProducts.findIndex(
        (product) => product.idProduct === productId
      );

      // amounts above the stock level are allowed (backorder), the user
      // confirms that in useAddToCart before this runs
      if (productIndex !== -1) {
        state.cartProducts[productIndex].amount += amount;
      } else {
        state.cartProducts.push({
          idProduct: productId,
          amount: amount,
          productData,
        });
      }
      shouldNotify && notify("Proizvod je u korpi", { type: "success" });
      saveCartProducts(state.cartProducts);
    },
    // a cart link (/korpa?dodaj=...): each product ends up at least at the
    // amount of the link, so opening the same link twice does not double it
    putProductsInCart: (
      state,
      action: {
        payload: { productId: string; amount: number; productData: ProductDataType }[];
        type: any;
      }
    ) => {
      latest(state);
      action.payload.forEach(({ productId, amount, productData }) => {
        const item = state.cartProducts.find((product) => product.idProduct === productId);
        if (item) {
          item.amount = Math.max(item.amount, amount);
          item.productData = productData;
        } else {
          state.cartProducts.push({ idProduct: productId, amount, productData });
        }
      });
      saveCartProducts(state.cartProducts);
    },
    decreaseProductWithAmount: (
      state,
      action: { payload: { productId: string; amount: number }; type: any }
    ) => {
      const { productId, amount } = action.payload;
      latest(state);

      const productIndex = state.cartProducts.findIndex(
        (product) => product.idProduct === productId
      );

      if (productIndex !== -1) {
        if (state.cartProducts[productIndex].amount > amount) {
          state.cartProducts[productIndex].amount -= amount;
        } else {
          state.cartProducts.splice(productIndex, 1);
        }
      }
      saveCartProducts(state.cartProducts);
    },
    removeProduct: (state, action) => {
      const { productId } = action.payload;
      latest(state);

      const productIndex = state.cartProducts.findIndex(
        (product) => product.idProduct === productId
      );

      if (productIndex !== -1) {
        state.cartProducts.splice(productIndex, 1);
      }
      saveCartProducts(state.cartProducts);
    },
    changeCartModalVisible: (state, action) => {
      state.cartModalVisible = action.payload;
      if (action.payload) {
        document.querySelector("body")?.classList.add("overflow-hidden");
      } else {
        document.querySelector("body")?.classList.remove("overflow-hidden");
      }
    },
    changeSuccessfulOrder: (
      state,
      action: { type: any; payload: SuccessfulOrderType }
    ) => {
      state.successfulOrder = action.payload;
    },

    changeCourier: (state, action: { type: any; payload: string | null }) => {
      state.courierId = action.payload;
    },
    changeCartProductsPrice: (state, action: { type: any; payload: number }) => {
      state.productsPrice = action.payload;
    },
    changePromoCodeInCart: (
      state,
      action: { type: any; payload: null | CouponType }
    ) => {
      state.promoCode = action.payload;
    },

    changeDiscount: (state, action) => {
      state.discount = action.payload
    }
  },
});

export const {
  changePointsInCart,
  resetCart,
  removeProduct,
  addProductWithAmount,
  putProductsInCart,
  changeCartModalVisible,
  decreaseProductWithAmount,
  changeSuccessfulOrder,
  changePromoCodeInCart,
  changeCourier,
  changeCartProductsPrice,
  changeDiscount,
  refreshCartProducts,
  syncCartFromStorage,
} = cart.actions;
export default cart.reducer;
