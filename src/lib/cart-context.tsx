"use client";

import * as React from "react";

export interface CartItem {
  productId: string;
  name: string;
  variant: string | null;
  price: number;
  quantity: number;
  maxStock?: number | null;
  imageUrl?: string | null;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = React.createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartItem[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  // Load from local storage
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem("nomibites_cart");
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch {
      // ignore
    } finally {
      setLoaded(true);
    }
  }, []);

  // Save to local storage
  React.useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("nomibites_cart", JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, loaded]);

  const addItem = React.useCallback((newItem: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === newItem.productId);
      if (existing) {
        const targetQty = existing.quantity + newItem.quantity;
        const cappedQty =
          newItem.maxStock !== undefined && newItem.maxStock !== null
            ? Math.min(targetQty, newItem.maxStock)
            : targetQty;
        return prev.map((i) =>
          i.productId === newItem.productId
            ? { ...i, quantity: cappedQty, maxStock: newItem.maxStock ?? i.maxStock }
            : i
        );
      }
      const initialQty =
        newItem.maxStock !== undefined && newItem.maxStock !== null
          ? Math.min(newItem.quantity, newItem.maxStock)
          : newItem.quantity;
      return [...prev, { ...newItem, quantity: initialQty }];
    });
  }, []);

  const removeItem = React.useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const updateQuantity = React.useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.productId !== productId) return i;
        const cappedQty =
          i.maxStock !== undefined && i.maxStock !== null
            ? Math.min(quantity, i.maxStock)
            : quantity;
        return { ...i, quantity: cappedQty };
      })
    );
  }, [removeItem]);

  const clearCart = React.useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = React.useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
