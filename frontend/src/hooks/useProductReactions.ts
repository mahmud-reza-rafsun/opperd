// hooks/useProductReactions.ts
// Like/save ekhono backend-e nai — tai shudhu ei device-er localStorage-e
// thake (zustand persist, cart-er motoi). Server success bole fake kichu
// dekhano hoy na; backend API ele ekhane sync jog hobe.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ReactionsStore {
    likedIds: string[];
    savedIds: string[];
    toggleLike: (id: string) => void;
    // double-tap-e shudhu like hoy, unlike hoy na (feed vibe)
    like: (id: string) => void;
    toggleSave: (id: string) => void;
}

const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

export const useProductReactions = create<ReactionsStore>()(
    persist(
        (set) => ({
            likedIds: [],
            savedIds: [],
            toggleLike: (id) => set((state) => ({ likedIds: toggle(state.likedIds, id) })),
            like: (id) =>
                set((state) =>
                    state.likedIds.includes(id)
                        ? state
                        : { likedIds: [...state.likedIds, id] },
                ),
            toggleSave: (id) => set((state) => ({ savedIds: toggle(state.savedIds, id) })),
        }),
        {
            name: 'opperd-reactions',
            partialize: (state) => ({ likedIds: state.likedIds, savedIds: state.savedIds }),
        },
    ),
);
