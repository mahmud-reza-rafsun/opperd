'use client';

// Real like backend sync. Card-e optimistic instant update hoy,
// API pichone chole — fail hole caller rollback kore.
import { useProductReactions } from '@/hooks/useProductReactions';

export const isDemoId = (id: string) => id.startsWith('demo-');

let minePromise: Promise<void> | null = null;

// Login user-er like kora id gula ekbar ene store-e bosai,
// jate sob card-e heart fill thik dekhay. Guest hole kichu na.
export function syncMyLikes(): Promise<void> {
    if (minePromise) return minePromise;
    minePromise = fetch('/api/products/likes/mine', { cache: 'no-store' })
        .then(async (res) => {
            if (!res.ok) return;
            const result = await res.json().catch(() => null);
            const ids = Array.isArray(result?.data) ? result.data : null;
            if (ids) useProductReactions.getState().setLikedIds(ids);
        })
        .catch(() => undefined);
    return minePromise;
}

export async function toggleLikeApi(
    productId: string,
): Promise<{ liked: boolean; likeCount: number } | null> {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}/like`, {
        method: 'POST',
    }).catch(() => null);
    if (!res || !res.ok) return null;
    const result = await res.json().catch(() => null);
    const data = result?.data;
    if (!data || typeof data.likeCount !== 'number') return null;
    return { liked: Boolean(data.liked), likeCount: data.likeCount };
}

// Click/view count: session-e product proti ekbar-i pathai,
// refresh spam-e count fule na.
export function recordProductView(productId: string) {
    if (isDemoId(productId)) return;
    try {
        const key = `opperd-viewed-${productId}`;
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, '1');
    } catch {
        // storage na thakleo view pathano jabe
    }
    void fetch(`/api/products/${encodeURIComponent(productId)}/view`, {
        method: 'POST',
        keepalive: true,
    }).catch(() => undefined);
}
