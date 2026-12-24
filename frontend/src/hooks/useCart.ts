// hooks/useCart.ts
import { create } from 'zustand';

export interface CartItem {
    id: string;
    name: string;
    price: number;
    image?: string;
    qty: number;
}

interface CartStore {
    items: CartItem[];
    addItem: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
    removeItem: (id: string) => void;
    changeQty: (id: string, qty: number) => void;
    clearCart: () => void;
}

export const useCart = create<CartStore>((set) => ({
    items: [],

    // eki product abar add korle qty bere jabe, notun kore add hobe na
    addItem: (item, qty = 1) =>
        set((state) => {
            const existing = state.items.find((i) => i.id === item.id);
            if (existing) {
                return {
                    items: state.items.map((i) =>
                        i.id === item.id ? { ...i, qty: i.qty + qty } : i
                    ),
                };
            }
            return { items: [...state.items, { ...item, qty }] };
        }),

    removeItem: (id) =>
        set((state) => ({ items: state.items.filter((i) => i.id !== id) })),

    // qty 1 er niche gele item ta cart theke bad diye dibo
    changeQty: (id, qty) =>
        set((state) => ({
            items:
                qty < 1
                    ? state.items.filter((i) => i.id !== id)
                    : state.items.map((i) => (i.id === id ? { ...i, qty } : i)),
        })),

    clearCart: () => set({ items: [] }),
}));
