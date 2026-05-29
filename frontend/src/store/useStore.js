import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAppStore = create(
  persist(
    (set, get) => ({
      // Theme
      theme: 'dark',
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        set({ theme: next });
      },
      applyTheme: () => {
        document.documentElement.setAttribute('data-theme', get().theme);
      },

      // Country & currency
      country: 'Mexico',
      currency: 'MXN',
      setCountry: (country) => {
        const currency = country === 'Mexico' ? 'MXN' : 'USD';
        set({ country, currency });
      },
      setCurrency: (currency) => set({ currency }),

      // Auth
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      logout: () => set({ token: null, user: null }),

      // Cart
      cart: [],
      addToCart: (item) => {
        const cart = get().cart;
        const existing = cart.find(
          (c) => c.variante_id === item.variante_id
        );
        if (existing) {
          set({
            cart: cart.map((c) =>
              c.variante_id === item.variante_id
                ? { ...c, cantidad: c.cantidad + (item.cantidad || 1) }
                : c
            ),
          });
        } else {
          set({ cart: [...cart, { ...item, cantidad: item.cantidad || 1 }] });
        }
      },
      decrement: (variante_id) => {
        const cart = get().cart;
        set({
          cart: cart
            .map((c) =>
              c.variante_id === variante_id
                ? { ...c, cantidad: c.cantidad - 1 }
                : c
            )
            .filter((c) => c.cantidad > 0),
        });
      },
      removeFromCart: (variante_id) =>
        set({ cart: get().cart.filter((c) => c.variante_id !== variante_id) }),
      clearCart: () => set({ cart: [] }),

      // Cart drawer
      cartOpen: false,
      openCart: () => set({ cartOpen: true }),
      closeCart: () => set({ cartOpen: false }),
    }),
    {
      name: 'newmecaps-store',
      partialize: (s) => ({
        theme: s.theme,
        country: s.country,
        currency: s.currency,
        token: s.token,
        user: s.user,
        cart: s.cart,
      }),
    }
  )
);

export const useCartTotals = () => {
  const { cart, currency } = useAppStore();
  const subtotal = cart.reduce((sum, item) => sum + item.precio_unitario * item.cantidad, 0);
  const count = cart.reduce((sum, item) => sum + item.cantidad, 0);
  const threshold = currency === 'MXN' ? 999 : 60;
  const progress = Math.min(100, (subtotal / threshold) * 100);
  const remaining = Math.max(0, threshold - subtotal);
  return { subtotal, count, threshold, progress, remaining };
};
