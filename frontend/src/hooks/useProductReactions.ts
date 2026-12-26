// hooks/useProductReactions.ts
// Like backend-e save hoy (ProductLike), store shudhu instant UI-r
// jonno. Login hole server theke liked id sync hoy (product-likes.ts).
// Save ekhono localStorage-ei thake.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ReactionsStore {
    likedIds: string[];
    savedIds: string[];
    toggleLike: (id: string) => void;
    // double-tap-e shudhu like hoy, unlike hoy na (feed vibe)
    like: (id: string) => void;
    toggleSave: (id: string) => void;
    setLikedIds: (ids: string[]) => void;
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
            setLikedIds: (ids) => set({ likedIds: ids }),
        }),
        {
            name: 'opperd-reactions',
            partialize: (state) => ({ likedIds: state.likedIds, savedIds: state.savedIds }),
        },
    ),
);
