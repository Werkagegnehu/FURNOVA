"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import type { SupportedCurrency } from "@/lib/currency";
import type { SerializedProduct } from "@/lib/catalog";
import type { ComputedCartSummary } from "@/lib/orders";
import type { DeliveryOptionKey } from "@/lib/ethiopia";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  preferredCurrency: SupportedCurrency;
}

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  currency: SupportedCurrency;
  setCurrency: (currency: SupportedCurrency) => void;
  cart: ComputedCartSummary;
  cartLoading: boolean;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  wishlistIds: Set<string>;
  quickViewProduct: SerializedProduct | null;
  setQuickViewProduct: (product: SerializedProduct | null) => void;
  compareList: SerializedProduct[];
  toggleCompare: (product: SerializedProduct) => void;
  clearCompare: () => void;
  refreshAuth: () => Promise<void>;
  refreshCart: (deliveryOption?: DeliveryOptionKey) => Promise<void>;
  addToCart: (
    productId: string,
    variantId?: string | null,
    quantity?: number,
    openDrawer?: boolean
  ) => Promise<boolean>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  toggleWishlist: (productId: string) => Promise<void>;
  showToast: (message: string, type?: ToastItem["type"]) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
}

const EMPTY_CART: ComputedCartSummary = {
  cartId: null,
  currency: "ETB",
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountAmount: 0,
  coupon: null,
  deliveryFee: 0,
  isFreeDelivery: false,
  total: 0,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currency, setCurrencyState] = useState<SupportedCurrency>("ETB");
  const [cart, setCart] = useState<ComputedCartSummary>(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [quickViewProduct, setQuickViewProduct] =
    useState<SerializedProduct | null>(null);
  const [compareList, setCompareList] = useState<SerializedProduct[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastItem["type"] = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const savedCurrency = window.localStorage.getItem("furnova_currency");
        if (savedCurrency === "USD" || savedCurrency === "ETB") {
          setCurrencyState(savedCurrency);
        }
        const savedCompare = window.localStorage.getItem("furnova_compare");
        if (savedCompare) {
          const parsed = JSON.parse(savedCompare) as SerializedProduct[];
          if (Array.isArray(parsed)) setCompareList(parsed.slice(0, 3));
        }
      } catch {
        // Ignore storage failures
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        user: AuthUser | null;
        wishlistProductIds?: string[];
      };
      setUser(data.user);
      setWishlistIds(new Set(data.wishlistProductIds ?? []));
      if (data.user?.preferredCurrency) {
        const saved = window.localStorage.getItem("furnova_currency");
        if (!saved) {
          setCurrencyState(data.user.preferredCurrency);
        }
      }
    } catch {
      // Keep graceful state
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshCart = useCallback(
    async (deliveryOption: DeliveryOptionKey = "ADDIS_WHITE_GLOVE") => {
      try {
        setCartLoading(true);
        const res = await fetch(
          `/api/cart?currency=${currency}&deliveryOption=${deliveryOption}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { cart: ComputedCartSummary };
        if (data.cart) setCart(data.cart);
      } catch {
        // Ignore transient network errors
      } finally {
        setCartLoading(false);
      }
    },
    [currency]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshAuth();
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshAuth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshCart();
    }, 0);
    return () => clearTimeout(timer);
  }, [refreshCart]);

  const setCurrency = useCallback(
    (next: SupportedCurrency) => {
      setCurrencyState(next);
      try {
        window.localStorage.setItem("furnova_currency", next);
      } catch {
        // Ignore
      }
      if (user) {
        void fetch("/api/account/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: user.name,
            phone: user.phone ?? "",
            preferredCurrency: next,
          }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const addToCart = useCallback(
    async (
      productId: string,
      variantId?: string | null,
      quantity = 1,
      openDrawer = true
    ): Promise<boolean> => {
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, variantId, quantity, currency }),
        });
        const data = (await res.json()) as {
          cart?: ComputedCartSummary;
          error?: string;
        };
        if (!res.ok || !data.cart) {
          showToast(data.error || "Could not add item to cart.", "error");
          return false;
        }
        setCart(data.cart);
        if (openDrawer) setIsCartOpen(true);
        showToast("Added to your shopping bag.", "success");
        return true;
      } catch {
        showToast("Network error while adding to cart.", "error");
        return false;
      }
    },
    [currency, showToast]
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      try {
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemId, quantity, currency }),
        });
        const data = (await res.json()) as {
          cart?: ComputedCartSummary;
          error?: string;
        };
        if (!res.ok || !data.cart) {
          showToast(data.error || "Unable to update quantity.", "error");
          return;
        }
        setCart(data.cart);
      } catch {
        showToast("Unable to update cart quantity.", "error");
      }
    },
    [currency, showToast]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      try {
        const res = await fetch(
          `/api/cart?itemId=${encodeURIComponent(itemId)}&currency=${currency}`,
          { method: "DELETE" }
        );
        const data = (await res.json()) as { cart?: ComputedCartSummary };
        if (res.ok && data.cart) {
          setCart(data.cart);
          showToast("Removed from your bag.", "info");
        }
      } catch {
        showToast("Unable to remove item.", "error");
      }
    },
    [currency, showToast]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const res = await fetch("/api/cart/coupon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, currency }),
        });
        const data = (await res.json()) as {
          cart?: ComputedCartSummary;
          message?: string;
          error?: string;
        };
        if (!res.ok || !data.cart) {
          return {
            ok: false,
            message: data.error || "Invalid discount code.",
          };
        }
        setCart(data.cart);
        return { ok: true, message: data.message || "Discount updated." };
      } catch {
        return { ok: false, message: "Could not apply discount code." };
      }
    },
    [currency]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        showToast("Sign in to save pieces to your personal wishlist.", "info");
        router.push(
          `/login?next=${encodeURIComponent(window.location.pathname)}`
        );
        return;
      }

      try {
        const res = await fetch("/api/account/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        const data = (await res.json()) as { saved?: boolean; error?: string };
        if (!res.ok) {
          showToast(data.error || "Could not update wishlist.", "error");
          return;
        }
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (data.saved) next.add(productId);
          else next.delete(productId);
          return next;
        });
        showToast(
          data.saved ? "Saved to your wishlist." : "Removed from wishlist.",
          "success"
        );
      } catch {
        showToast("Could not update wishlist.", "error");
      }
    },
    [user, router, showToast]
  );

  const toggleCompare = useCallback(
    (product: SerializedProduct) => {
      setCompareList((prev) => {
        const exists = prev.some((p) => p.id === product.id);
        let next: SerializedProduct[];
        if (exists) {
          next = prev.filter((p) => p.id !== product.id);
        } else if (prev.length >= 3) {
          showToast("You can compare up to 3 pieces side-by-side.", "info");
          next = [...prev.slice(1), product];
        } else {
          next = [...prev, product];
          showToast(`${product.name} added to comparison.`, "success");
        }
        try {
          window.localStorage.setItem("furnova_compare", JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => {
    setCompareList([]);
    try {
      window.localStorage.removeItem("furnova_compare");
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      user,
      authLoading,
      currency,
      setCurrency,
      cart,
      cartLoading,
      isCartOpen,
      setIsCartOpen,
      isSearchOpen,
      setIsSearchOpen,
      wishlistIds,
      quickViewProduct,
      setQuickViewProduct,
      compareList,
      toggleCompare,
      clearCompare,
      refreshAuth,
      refreshCart,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      applyCoupon,
      toggleWishlist,
      showToast,
      toasts,
      dismissToast,
    }),
    [
      user,
      authLoading,
      currency,
      setCurrency,
      cart,
      cartLoading,
      isCartOpen,
      isSearchOpen,
      wishlistIds,
      quickViewProduct,
      compareList,
      toggleCompare,
      clearCompare,
      refreshAuth,
      refreshCart,
      addToCart,
      updateCartQuantity,
      removeCartItem,
      applyCoupon,
      toggleWishlist,
      showToast,
      toasts,
      dismissToast,
    ]
  );

  return (
    <MotionConfig reducedMotion="user">
      <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
    </MotionConfig>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider.");
  }
  return ctx;
}
