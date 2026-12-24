import {
    Building2,
    Briefcase,
    Mail,
    Target,
    Users,
    Sparkles,
    CheckCircle2,
    Clock,
    Globe,
    LucideIcon,
    Handshake,
    ShieldCheck,
    MessageCircle,
} from "lucide-react";

export interface PolicySection {
    id: string;
    icon: LucideIcon;
    title: string;
    items: string[];
}

export interface PolicyData {
    title: string;
    lastUpdated: string;
    description: string;
    sections: PolicySection[];
}

export const COMPANY_DATA: Record<string, PolicyData> = {
    about: {
        title: "About Opperd",
        lastUpdated: "December 2026",
        description:
            "Opperd is a second-hand marketplace. People post their used products, Opperd sells them and handles payment and delivery, and the seller gets paid after the sale.",
        sections: [
            {
                id: "A",
                icon: Building2,
                title: "Who We Are & Our Mission",
                items: [
                    "Opperd makes buying and selling second-hand products simple and safe.",
                    "Sellers post their own products. Opperd runs the marketplace, secure payment (Stripe and SSLCommerz bKash/Nagad) and delivery through our partners.",
                    "Our goal is to give quality used products a second life and help people save money.",
                ],
            },
            {
                id: "B",
                icon: Target,
                title: "How the Marketplace Works",
                items: [
                    "Sellers create a free account and post a product with photos, condition and price.",
                    "Buyers order and pay securely at checkout. Opperd coordinates delivery to the buyer.",
                    "After delivery, the seller receives the sale price minus Opperd commission.",
                ],
            },
            {
                id: "C",
                icon: ShieldCheck,
                title: "Safety & Trust",
                items: [
                    "Users can report suspicious listings, fake profiles, or unsafe behaviour.",
                    "We remove listings that break our rules and may suspend accounts that repeatedly violate them.",
                    "Payments stay inside Opperd checkout, so buyers and sellers are protected.",
                ],
            },
            {
                id: "D",
                icon: Sparkles,
                title: "Our Commitments",
                items: [
                    "Clear and simple rules for all users.",
                    "Protection of your personal data in line with EU GDPR and UK GDPR.",
                    "Responsive support for account and platform issues.",
                ],
            },
        ],
    },
    career: {
        title: "Careers at Opperd",
        lastUpdated: "December 2026",
        description:
            "Join our team building a safe and simple marketplace for people across the EU and UK.",
        sections: [
            {
                id: "A",
                icon: Users,
                title: "Life at Opperd",
                items: [
                    "Friendly team culture where your ideas matter.",
                    "Opportunities to learn and grow as the platform expands.",
                    "Remote-friendly work arrangements where possible.",
                ],
            },
            {
                id: "B",
                icon: Briefcase,
                title: "Open Roles",
                items: [
                    "Full-Stack Web Engineer (Next.js / Node.js / TypeScript)",
                    "Trust & Safety Specialist",
                    "Customer Support Executive",
                    "Marketing Executive (EU & UK markets)",
                ],
            },
            {
                id: "C",
                icon: CheckCircle2,
                title: "How to Apply",
                items: [
                    "Send your CV, portfolio or GitHub profile, and a short cover note to contact.opperd@gmail.com.",
                    "Process: Application Review -> Short Interview -> Practical Task -> Final Decision.",
                ],
            },
        ],
    },
    "case-studies": {
        title: "How Buyers & Sellers Use Opperd",
        lastUpdated: "December 2026",
        description:
            "Examples of how people use Opperd to sell and buy pre-owned products.",
        sections: [
            {
                id: "A",
                icon: Handshake,
                title: "Selling Used Electronics",
                items: [
                    "Situation: A seller wants to sell an old laptop.",
                    "How it works: The seller posts the laptop with photos and condition. A buyer orders and pays at checkout, and Opperd arranges delivery.",
                    "Outcome: The buyer receives the laptop, and the seller is paid the price minus commission.",
                ],
            },
            {
                id: "B",
                icon: Users,
                title: "Buying Used Furniture",
                items: [
                    "Situation: A buyer is furnishing a new flat on a budget.",
                    "How it works: The buyer browses listings, orders the sofa and pays securely. Delivery is arranged through Opperd partners.",
                    "Outcome: The buyer saves money compared with buying new.",
                ],
            },
        ],
    },
    contact: {
        title: "Contact Opperd",
        lastUpdated: "December 2026",
        description:
            "Have a question about the platform, your account, or a listing? Get in touch with our team.",
        sections: [
            {
                id: "A",
                icon: Mail,
                title: "Direct Contact Information",
                items: [
                    "Email: contact.opperd@gmail.com",
                    "Serving buyers and sellers with secure payment and delivery",
                ],
            },
            {
                id: "B",
                icon: Clock,
                title: "Response Time",
                items: [
                    "We aim to reply to emails within 2 business days.",
                    "Urgent safety reports are prioritised.",
                ],
            },
            {
                id: "C",
                icon: MessageCircle,
                title: "Reporting & Feedback",
                items: [
                    "Report a listing or user through the report button on the listing page.",
                    "Send general feedback or suggestions to our email address above.",
                ],
            },
            {
                id: "D",
                icon: Globe,
                title: "Availability",
                items: [
                    "International payment by Stripe; bKash/Nagad payment in Bangladesh via SSLCommerz.",
                ],
            },
        ],
    },
};
