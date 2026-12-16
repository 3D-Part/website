import { useEffect, useRef } from "react";

// the top of the list (its title bar), just under the sticky header
const listTop = (el: HTMLElement) => {
  const header =
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY - header - 16);
};

/**
 * A filter or sort changed: the visitor sees the new list from its first
 * product, on the right of the filters, instead of the page jumping to its top.
 * While the new products load the list keeps its height, so the browser does
 * not pull the page up when the old rows go; then the page moves to the list's
 * top if it was further down. Nothing happens on the first load or when the
 * listing comes back through the browser's back button.
 */
export const useScrollToListOnChange = (key: string, isLoading: boolean, skip = false) => {
  const ref = useRef<HTMLDivElement>(null);
  const firstKey = useRef(key);
  // after a change: waiting for the new products to start loading, then loading
  const stage = useRef<"idle" | "waiting" | "loading">("idle");

  const moveToList = () => {
    const el = ref.current;
    if (!el) return;
    const top = listTop(el);
    if (window.scrollY <= top + 1) return;
    window.scrollTo({ top, behavior: "smooth" });
    // the header bar changes its height on the way up, which moves the list;
    // once the page stops, it is put right under the header
    let tries = 2;
    const settle = () => {
      const now = listTop(el);
      if (Math.abs(window.scrollY - now) > 4 && tries-- > 0) {
        window.scrollTo({ top: now, behavior: "smooth" });
        window.addEventListener("scrollend", settle, { once: true });
      }
    };
    window.addEventListener("scrollend", settle, { once: true });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || key === firstKey.current) return;
    firstKey.current = key;
    if (skip) return;
    stage.current = "waiting";
    el.style.minHeight = `${el.offsetHeight}px`;
    moveToList();
    // a change that loads nothing must not keep the height for good
    const timer = setTimeout(() => {
      if (stage.current !== "waiting") return;
      stage.current = "idle";
      el.style.minHeight = "";
    }, 3000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (isLoading && stage.current === "waiting") stage.current = "loading";
    else if (!isLoading && stage.current === "loading") {
      stage.current = "idle";
      el.style.minHeight = "";
      moveToList();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  return ref;
};
