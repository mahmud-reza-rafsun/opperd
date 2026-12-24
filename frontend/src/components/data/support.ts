import {
    HelpCircle, BookOpen, LifeBuoy, Terminal, ShieldAlert, Wrench,
    Package, Camera, Tag, LucideIcon, CreditCard, Truck, Wallet, RotateCcw,
} from "lucide-react";

export interface PolicySection { id: string; icon: LucideIcon; title: string; items: string[]; }
export interface PolicyData { title: string; lastUpdated: string; description: string; sections: PolicySection[]; }

export const SUPPORT_DATA: Record<string, PolicyData> = {
    faq: {
        title: "Frequently Asked Questions",
        lastUpdated: "December 2026",
        description: "Clear answers about buying, selling, payment, delivery and refunds on Opperd.",
        sections: [
            { id: "A", icon: HelpCircle, title: "General", items: [
                "Q: What is Opperd? — A: A second-hand marketplace. People post their used products, Opperd sells them, and the seller gets paid after the sale.",
                "Q: Do I need an account to sell? — A: Yes. Create a free account first, then you can post products.",
                "Q: Is listing free? — A: Yes. Opperd takes a commission only when your product sells.",
            ]},
            { id: "B", icon: Tag, title: "Selling", items: [
                "Q: How do I sell? — A: Log in, tap Sell, add up to 6 photos, title, category, condition, price and description, then publish.",
                "Q: When do I get my money? — A: After the order is delivered and completed. Your earning (price minus commission) shows in Sales & Earnings.",
                "Q: Can I edit or delete my product? — A: Yes, anytime from your dashboard, until it sells.",
            ]},
            { id: "C", icon: CreditCard, title: "Buying & Payment", items: [
                "Q: How do I pay? — A: At checkout choose Stripe for international card payment, or bKash/Nagad (via SSLCommerz) in Bangladesh.",
                "Q: Is payment safe? — A: Yes. Stripe and SSLCommerz process payment securely. Opperd never sees your card number or PIN.",
                "Q: Payment failed, was money taken? — A: No. Retry payment anytime from My Orders.",
            ]},
            { id: "D", icon: Truck, title: "Delivery & Refunds", items: [
                "Q: How is the product delivered? — A: Through our delivery partners. Track your order in My Orders.",
                "Q: Can I return a product? — A: Within 3 days of delivery if it is not delivered, seriously damaged, or clearly different from the listing. Change of mind is not covered.",
                "Q: How do refunds come back? — A: To your original payment method — card, or bKash/Nagad.",
            ]},
        ],
    },
    guide: {
        title: "Buying & Selling Guide",
        lastUpdated: "December 2026",
        description: "Step by step: how to buy and sell second-hand products on Opperd.",
        sections: [
            { id: "A", icon: BookOpen, title: "For Buyers", items: [
                "Browse or search products. Check photos, condition and description carefully.",
                "Tap Buy Now, or Add to Cart and check out when ready.",
                "Pay with Stripe (international) or bKash/Nagad (Bangladesh).",
                "Track delivery in My Orders. Report any problem within 3 days of delivery.",
            ]},
            { id: "B", icon: Package, title: "For Sellers", items: [
                "Create an account — selling is not possible without one.",
                "Tap Sell, upload clear photos, set category, condition and a fair price.",
                "When your product sells, pack it safely and hand it over for delivery.",
                "After delivery completes, your earning (price minus commission) is released. See it in Sales & Earnings.",
            ]},
            { id: "C", icon: Camera, title: "Photo Tips", items: [
                "Use natural daylight and a plain background.",
                "Show front, back, sides and any damaged area honestly — honest photos sell faster and avoid refunds.",
            ]},
        ],
    },
    tech_help: {
        title: "Website & Account Help",
        lastUpdated: "December 2026",
        description: "Help with your account, login and common website problems.",
        sections: [
            { id: "A", icon: Terminal, title: "Account & Login", items: [
                "Forgot password: use the reset option on the login page and follow the email code.",
                "Change password, profile, privacy and notifications: go to Settings.",
                "Deactivate or delete your account: Settings, danger zone at the bottom.",
            ]},
            { id: "B", icon: Wrench, title: "Common Issues", items: [
                "Page not loading: refresh, or clear browser cache and try again.",
                "Photos not uploading: use JPG/PNG/WebP images, maximum 6 photos per product.",
                "Payment page not opening: check your internet, then retry from My Orders.",
            ]},
        ],
    },
    support: {
        title: "Customer Support",
        lastUpdated: "December 2026",
        description: "How to reach the Opperd team for orders, refunds, listings or account help.",
        sections: [
            { id: "A", icon: LifeBuoy, title: "Contact Support", items: [
                "Email: contact.opperd@gmail.com",
                "Include your account email and order number (for order/refund issues) so we can help fast.",
                "We aim to reply within 2 business days. Refund and safety reports are handled first.",
            ]},
            { id: "B", icon: ShieldAlert, title: "Reports & Safety", items: [
                "Report fake listings, fraud or unsafe behaviour by email with the product link or screenshot.",
                "Never pay outside Opperd checkout and never share your PIN, OTP or password.",
                "For urgent safety concerns, contact your local emergency services first.",
            ]},
        ],
    },
};
