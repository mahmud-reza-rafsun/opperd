import type { Metadata } from 'next';
import CheckoutView from './CheckoutView';

export const metadata: Metadata = {
    title: 'Checkout | Opperd',
    description: 'Enter your delivery details and place your order.',
};

export default function CheckoutPage() {
    return (
        <main className="min-h-screen bg-background">
            <CheckoutView />
        </main>
    );
}
