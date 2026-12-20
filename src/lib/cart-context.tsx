'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface CartItem {
  _id: string;
  name: string;
  price: number;
  image: string;
  qty: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: Omit<CartItem, 'qty'>, qty: number) => void;
  removeItem: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  count: number;
  total: number;
}

const CartContext = createContext<CartContextType>({
  items: [],
  addItem: () => {},
  removeItem: () => {},
  setQty: () => {},
  count: 0,
  total: 0,
});

export function CartProvider({ children, initialState = [] }: { children: ReactNode, initialState?: CartItem[] }) {
  const [items, setItems] = useState<CartItem[]>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lumiere-cart');
      if (saved) setItems(JSON.parse(saved));
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem('lumiere-cart', JSON.stringify(items));
    document.cookie = `lumiere-cart=${encodeURIComponent(JSON.stringify(items))}; path=/; max-age=31536000`;
  }, [items, hydrated]);

  const addItem = (product: Omit<CartItem, 'qty'>, qty: number) => {
    setItems(prev => {
      const existing = prev.find(i => i._id === product._id);
      if (existing) {
        return prev.map(i =>
          i._id === product._id ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [...prev, { ...product, qty }];
    });
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(i => i._id !== id));
  };

  const setQty = (id: string, qty: number) => {
    const q = Math.max(1, Math.min(99, Math.floor(qty) || 1));
    setItems(prev => prev.map(i => (i._id === id ? { ...i, qty: q } : i)));
  };

  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, setQty, count, total }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
