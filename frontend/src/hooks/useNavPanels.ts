// hooks/useNavPanels.ts
import { create } from "zustand";

// Search popup ar cart drawer-er open state ek jaygay —
// top navbar ar mobile bottom nav duijayga thekei eki panel khulbe,
// route change hobe na.
interface NavPanelsStore {
    searchOpen: boolean;
    cartOpen: boolean;
    setSearchOpen: (open: boolean) => void;
    setCartOpen: (open: boolean) => void;
}

export const useNavPanels = create<NavPanelsStore>()((set) => ({
    searchOpen: false,
    cartOpen: false,
    setSearchOpen: (open) => set({ searchOpen: open }),
    setCartOpen: (open) => set({ cartOpen: open }),
}));
