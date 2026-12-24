import {
    ShieldCheck, FileText, Lock, Globe, Scale, UserCheck, Server,
    ShieldAlert, LucideIcon, Cookie, Users, Tag, Ban, CreditCard,
    Truck, RotateCcw, Wallet,
} from "lucide-react";

export interface PolicySection { id: string; icon: LucideIcon; title: string; items: string[]; }
export interface PolicyData { title: string; lastUpdated: string; description: string; sections: PolicySection[]; }

export const LEGAL_POLICIES: Record<string, PolicyData> = {
    terms: {
        title: "Terms & Conditions",
        lastUpdated: "December 2026",
        description: "The rules for buying and selling second-hand products on Opperd. By using Opperd you agree to these terms.",
        sections: [
            { id: "A", icon: FileText, title: "Your Account", items: [
                "You must be 18 or older to buy or sell on Opperd.",
                "An account is required to sell. You cannot post a product without creating an account first.",
                "Use your real name, email and phone number. One person, one account.",
                "You are responsible for everything done from your account. Keep your password private.",
                "We may suspend or delete accounts that break these terms, post fake products, or commit fraud.",
            ]},
            { id: "B", icon: Tag, title: "Selling on Opperd", items: [
                "You must own the product and have the legal right to sell it.",
                "Describe the condition honestly: defects, damage, missing parts and accessories must be stated clearly with real photos.",
                "Each listing is one single used item. When it sells, the listing closes automatically.",
                "Opperd may review, edit, reject or remove any listing that is misleading, illegal or against these terms.",
                "Prohibited: stolen, counterfeit or illegal items, weapons, hazardous materials, and anything banned by law.",
            ]},
            { id: "C", icon: Wallet, title: "Commission & Seller Payout", items: [
                "Listing a product is free. Opperd charges a commission only when your product sells.",
                "The commission rate is shown in your seller dashboard. It is deducted automatically from the sale price — you never pay it separately.",
                "Your earnings (sale price minus commission) appear in Sales & Earnings in your dashboard.",
                "Payout is released after the order is delivered and completed. If a refund is approved, the earning for that order is cancelled.",
            ]},
            { id: "D", icon: CreditCard, title: "Buying & Payment", items: [
                "Prices are set by sellers. The total you pay (price, delivery charge, any discount) is shown clearly at checkout before you pay.",
                "International payment is processed securely by Stripe. Payment in Bangladesh (bKash / Nagad) is processed securely by SSLCommerz.",
                "Opperd never sees or stores your card number, bKash/Nagad PIN or OTP. Never share them with anyone.",
                "An order is confirmed only after payment succeeds. If payment fails, no money is taken and you can retry from your orders page.",
                "You cannot buy your own product.",
            ]},
            { id: "E", icon: Truck, title: "Delivery", items: [
                "Products are delivered through our delivery partners. Delivery charge, if any, is shown at checkout.",
                "You can track your order status anytime from My Orders: confirmed, shipped, delivered, completed.",
                "Give a correct delivery address and phone number. Failed delivery due to a wrong address may be charged again.",
            ]},
            { id: "F", icon: RotateCcw, title: "Returns & Refunds", items: [
                "Second-hand products are sold in the condition described. Small signs of use shown in the listing are not a reason for return.",
                "You can request a refund within 3 days of delivery if the item is not delivered, is seriously damaged, or is clearly different from the listing description.",
                "To request a refund, contact support with your order number and photos of the problem.",
                "Approved refunds go back to your original payment method (Stripe card, or bKash/Nagad). Bank/card refunds may take a few business days.",
                "Change of mind is not covered, because each item is a single second-hand unit.",
            ]},
            { id: "G", icon: Scale, title: "General", items: [
                "Opperd runs the marketplace, payment flow and delivery coordination between buyer and seller.",
                "We may update these terms. The latest version is always shown here with its update date.",
                "For any dispute, contact support first — we will review the order, listing and delivery record and decide fairly.",
            ]},
        ],
    },
    privacy: {
        title: "Privacy Policy",
        lastUpdated: "December 2026",
        description: "What personal data Opperd collects, why we use it, and the control you have over it.",
        sections: [
            { id: "A", icon: ShieldCheck, title: "What We Collect", items: [
                "Account: name, username, email, phone, profile photo and bio.",
                "Listings: product photos, descriptions, prices and condition details you publish.",
                "Orders: delivery name, address, phone, order history and payment status. We do not store card numbers or mobile-banking PINs — Stripe and SSLCommerz handle payment data.",
                "Technical: device, browser and usage data needed to keep the site secure and working.",
            ]},
            { id: "B", icon: Lock, title: "How We Use It", items: [
                "To run your account, show your listings, process orders, delivery and seller payouts.",
                "To send order updates and important account emails. Marketing messages only if you allow them in settings.",
                "To prevent fraud, fake listings and misuse of the platform.",
                "We do not sell your personal data to anyone.",
            ]},
            { id: "C", icon: Users, title: "Who Sees Your Data", items: [
                "Your public profile shows only what your privacy settings allow (you can hide your email and phone, or make your profile private).",
                "Delivery partners receive only the name, address and phone needed to deliver your order.",
                "Payment providers (Stripe, SSLCommerz) receive only what they need to process your payment.",
            ]},
            { id: "D", icon: Cookie, title: "Cookies", items: [
                "Essential cookies keep you logged in and keep your cart saved.",
                "You can delete cookies anytime in your browser; you may need to log in again.",
            ]},
            { id: "E", icon: UserCheck, title: "Your Control", items: [
                "Edit your profile, privacy and notification settings anytime from Settings.",
                "Deactivate your account anytime — log in again to reactivate it.",
                "Delete your account permanently from Settings. Order records we must keep by law are retained only as required.",
            ]},
        ],
    },
    gdpr: {
        title: "GDPR Compliance & Your Data Rights",
        lastUpdated: "December 2026",
        description: "Your rights over your personal data under EU GDPR and UK GDPR, and how to use them on Opperd.",
        sections: [
            { id: "A", icon: Globe, title: "Your Rights", items: [
                "Access: get a copy of the personal data we hold about you.",
                "Correction: fix wrong or outdated information — most of it directly in Settings.",
                "Erasure: delete your account and personal data, except records we must keep by law (for example tax and payment records).",
                "Portability: receive your data in a readable, portable format.",
                "Objection & Restriction: object to certain uses of your data, such as marketing, at any time.",
                "Withdraw consent: turn off marketing and optional notifications anytime in Settings.",
            ]},
            { id: "B", icon: Server, title: "How We Protect Data", items: [
                "All traffic is encrypted (HTTPS). Passwords are stored hashed, never in plain text.",
                "Payment data is handled by Stripe and SSLCommerz, not stored on Opperd servers.",
                "Access to personal data is limited to authorised staff only.",
                "If a data breach risks your rights, we will notify you and the relevant authority within the time the law requires.",
            ]},
            { id: "C", icon: Scale, title: "How to Exercise Your Rights", items: [
                "Email contact.opperd@gmail.com from your account email. We reply within 30 days.",
                "If you are not satisfied, you may complain to your local data protection authority (for example the ICO in the UK, or your national authority in the EU).",
            ]},
        ],
    },
    buyer_seller: {
        title: "Buyer & Seller Responsibilities",
        lastUpdated: "December 2026",
        description: "Clear responsibilities so every sale on Opperd is fair for both sides.",
        sections: [
            { id: "A", icon: UserCheck, title: "Sellers Must", items: [
                "Post only products you own, with real photos and honest condition details.",
                "Pack the product safely and hand it over for delivery on time.",
                "Accept that commission is deducted from the sale price and payout comes after delivery is completed.",
                "Accept a refund if the delivered item is seriously different from your listing.",
            ]},
            { id: "B", icon: UserCheck, title: "Buyers Must", items: [
                "Read the condition and photos carefully before buying — the item is second-hand.",
                "Pay only through Opperd checkout (Stripe, or bKash/Nagad via SSLCommerz). Payments outside Opperd are not protected.",
                "Give a correct delivery address and be available to receive the product.",
                "Report any problem within 3 days of delivery, with photos.",
            ]},
            { id: "C", icon: ShieldAlert, title: "Safety Rules", items: [
                "Never share your password, card details, bKash/Nagad PIN or OTP with anyone — Opperd will never ask for them.",
                "Report fake listings or suspicious behaviour to support.",
                "Accounts involved in fraud will be banned and reported where required by law.",
            ]},
        ],
    },
};
