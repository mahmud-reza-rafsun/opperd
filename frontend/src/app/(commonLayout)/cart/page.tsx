import type { Metadata } from 'next';
import CartView from './CartView';

export const metadata: Metadata = {
    title: 'Cart | Opperd',
    description: 'Review the items in your cart before checkout.',
    robots: { index: false, follow: false },
};

export default function CartPage() {
    return (
        <main className="min-h-screen bg-background">
            <CartView />
        </main>
    );
}
