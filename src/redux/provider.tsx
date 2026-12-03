"use client";

import { useEffect } from "react";
import { store } from "./store";
import { Provider } from "react-redux";
import { syncCartFromStorage } from "./slices/cart/cartSlice";
import { getCartProducts } from "@/shared/helper/cartProducts";

// Hydration must see what the server rendered, even if a fetch already finished
const serverState = store.getState();

export function Providers({ children }: { children: React.ReactNode }) {
  // the cart changed in another tab of the shop: this tab shows it at once
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === "cartProducts" || event.key === null) {
        store.dispatch(syncCartFromStorage(getCartProducts()));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <Provider store={store} serverState={serverState}>
      {children}
    </Provider>
  );
}
