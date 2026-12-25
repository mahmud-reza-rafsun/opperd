"use client";

import { useState } from "react";
import Link from "next/link";
import { FaInstagram } from "react-icons/fa";
import { LEGAL_POLICIES, PolicyData } from "@/components/data/policies";
import LegalModal from "@/components/modules/FooterModal/FooterModal";
import { COMPANY_DATA } from "@/components/data/company";
import { SUPPORT_DATA } from "@/components/data/support";
import LogoMark from "@/components/Layout/Logo";
import { useLanguage } from "@/hooks/useLanguage";
import type { TranslationKey } from "@/lib/i18n-data";

const ADDRESS = "Dhaka, Bangladesh";
const PHONE = "+880 162-87455220";
const EMAIL = "support.opperd@gmail.com";

// Shudhu asol account-er link-i rakha hoyeche, baki gulo "#" chilo.
const SOCIALS = [
    { label: "Instagram", href: "https://www.instagram.com/opperd.inc", icon: FaInstagram },
];

type LinkItem =
    | { label: string; href: string }
    | { label: string; key: string };

type LinkGroup = {
    title: string;
    titleKey: TranslationKey;
    links: LinkItem[];
};

const LINK_GROUPS: LinkGroup[] = [
    {
        title: "Company",
        titleKey: "company",
        links: [
            { label: "About Us", key: "about" },
            { label: "Career", key: "career" },
            { label: "Contact us", key: "contact" },
        ],
    },
    {
        title: "Support",
        titleKey: "support",
        links: [
            { label: "FAQ", key: "faq" },
            { label: "Support", key: "support" },
        ],
    },
    {
        title: "Legal Policies",
        titleKey: "legal",
        links: [
            { label: "Terms & Conditions", key: "terms" },
            { label: "Privacy Policy", key: "privacy" },
            { label: "GDPR Compliance", key: "gdpr" },
        ],
    },
];

export default function Footer() {
    const t = useLanguage((state) => state.t);
    useLanguage((state) => state.code);
    const [activePolicy, setActivePolicy] = useState<PolicyData | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleOpenPolicy = (key: string) => {
        const policy =
            (COMPANY_DATA[key] as unknown as PolicyData) ||
            (SUPPORT_DATA[key] as unknown as PolicyData) ||
            LEGAL_POLICIES[key];

        if (policy) {
            setActivePolicy(policy);
            setIsModalOpen(true);
        } else {
            console.warn(`Policy data not found for key: ${key}`);
        }
    };

    return (
        <div className="bg-neutral-50/50 dark:bg-neutral-950 bg-[radial-gradient(ellipse_at_bottom_right,rgba(0,0,0,0.12),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_bottom_right,rgba(255,255,255,0.06),transparent_60%)]">
            <footer className="relative overflow-hidden px-4 sm:px-5 lg:px-0">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 "
                />
                <div className="container relative mx-auto min-w-0 pt-10 sm:pt-14">
                    {/* Main row */}
                    <div className="grid grid-cols-1 gap-8 py-10 sm:py-14 lg:grid-cols-[1.4fr_auto_auto_auto] lg:gap-20">
                        {/* Brand + contact */}
                        <div>
                            <Link href="/" aria-label="Opperd home" className="inline-flex min-h-10 items-center gap-2">
                                <LogoMark className="h-11 w-11" />
                            </Link>

                            <div className="mt-3">
                                <h4 className="text-sm font-semibold text-neutral-950 dark:text-white">Address</h4>
                                <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{ADDRESS}</p>
                            </div>

                            <div className="mt-3">
                                <h4 className="text-sm font-semibold text-neutral-950 dark:text-white">Contact Info</h4>
                                <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400"><a href={`tel:${PHONE.replace(/[^+\d]/g, "")}`} className="hover:text-neutral-950 dark:hover:text-white">{PHONE}</a></p>
                                <p className="mt-1 text-xs break-all text-neutral-600 dark:text-neutral-400"><a href={`mailto:${EMAIL}`} className="hover:text-neutral-950 dark:hover:text-white">{EMAIL}</a></p>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center gap-1">
                                {SOCIALS.map(({ label, href, icon: Icon }) => (
                                    <a
                                        key={label}
                                        href={href}
                                        target="_blank"
                                        rel="noreferrer"
                                        aria-label={label}
                                        className="flex h-10 w-10 items-center justify-center rounded-md text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
                                    >
                                        <Icon className="h-5 w-5" />
                                    </a>
                                ))}
                            </div>
                        </div>

                        {/* Company & Support (Mobile e pasapashi) */}
                        <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:contents">
                            {LINK_GROUPS.slice(0, 2).map((group) => (
                                <div key={t(group.titleKey)} className="lg:text-right">
                                    <h4 className="text-sm font-semibold text-neutral-950 dark:text-white">
                                        {t(group.titleKey)}
                                    </h4>
                                    <ul className="mt-5 space-y-1.5">
                                        {group.links.map((link) => (
                                            <li key={link.label}>
                                                {"key" in link ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenPolicy(link.key)}
                                                        className="inline-flex min-h-9 cursor-pointer items-center py-1 text-left text-xs break-words text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
                                                    >
                                                        {link.label}
                                                    </button>
                                                ) : (
                                                    <Link
                                                        href={link.href}
                                                        className="inline-flex min-h-9 items-center py-1 text-xs break-words text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
                                                    >
                                                        {link.label}
                                                    </Link>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>

                        {/* Legal Policy (Mobile e niche) */}
                        {LINK_GROUPS.slice(2).map((group) => (
                            <div key={t(group.titleKey)} className="lg:text-right">
                                <h4 className="text-sm font-semibold text-neutral-950 dark:text-white">
                                    {t(group.titleKey)}
                                </h4>
                                <ul className="mt-5 space-y-1.5">
                                    {group.links.map((link) => (
                                        <li key={link.label}>
                                            {"key" in link ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenPolicy(link.key)}
                                                    className="inline-flex min-h-9 cursor-pointer items-center py-1 text-left text-xs break-words text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
                                                >
                                                    {link.label}
                                                </button>
                                            ) : (
                                                <Link
                                                    href={link.href}
                                                    className="inline-flex min-h-9 items-center py-1 text-xs break-words text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
                                                >
                                                    {link.label}
                                                </Link>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Legal Policy Modal */}
                <LegalModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    data={activePolicy}
                />
            </footer>
            <div className="border-t border-zinc-100 px-4 py-2.5 text-center text-sm break-words text-muted-foreground dark:border-zinc-800/60">
                <p>© 2026 Opperd. All rights reserved.</p>
            </div>
        </div>
    );
}
