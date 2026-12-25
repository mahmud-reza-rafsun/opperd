'use client';

import Link from 'next/link';
import React from 'react';
import { BadgeCheck, Quote, ShieldCheck, Tag } from 'lucide-react';
import LogoMark from '@/components/Layout/Logo';

// Login / signup — ek-i split design: left form, right brand panel.
// Mobile-e panel lukano, form full width.
export default function AuthShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-white dark:bg-neutral-950 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="grid min-h-full lg:grid-cols-2">
                {/* Left — form */}
                <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16 xl:px-24">
                    <Link
                        href="/"
                        aria-label="Opperd home"
                        className="flex items-center gap-2 text-2xl font-bold tracking-tight text-primary"
                    >
                        <LogoMark className="h-9 w-9" />
                        Opperd
                    </Link>
                    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
                        {children}
                    </div>
                </div>

                {/* Right — brand panel (desktop only) */}
                <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-center lg:px-16 xl:px-20">
                    {/* soft light glow, screenshot-er moto */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/25 blur-3xl"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-[#004C99]/50 blur-3xl"
                    />
                    <div className="relative">
                        <h2 className="max-w-lg text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">
                            Buy and sell pre-loved products with confidence
                        </h2>
                        <Quote className="mt-10 h-7 w-7 fill-white/90 text-white/90" aria-hidden="true" />
                        <p className="mt-3 max-w-md text-lg leading-relaxed text-white/90">
                            Post what you no longer need, find quality second-hand
                            products at fair prices, and let Opperd handle the sale
                            for you.
                        </p>

                        <div className="mt-16 flex items-center gap-4">
                            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                                Why Opperd
                            </span>
                            <span className="h-px flex-1 bg-white/30" />
                        </div>
                        <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm font-medium">
                            <li className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                Secure checkout
                            </li>
                            <li className="flex items-center gap-2">
                                <Tag className="h-4 w-4" aria-hidden="true" />
                                Fair second-hand prices
                            </li>
                            <li className="flex items-center gap-2">
                                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                                Sell with your account
                            </li>
                        </ul>
                    </div>
                </aside>
            </div>
        </div>
    );
}

// Screenshot-er moto: label upore, icon shoho input, placeholder bhitore.
export const AuthField: React.FC<{
    id: string;
    label: string;
    type: string;
    value: string;
    name?: string;
    autoComplete?: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder: string;
    icon: React.ReactNode;
    rightIcon?: React.ReactNode;
    onRightIconClick?: () => void;
    rightIconLabel?: string;
}> = ({ id, label, type, value, name, autoComplete, onChange, placeholder, icon, rightIcon, onRightIconClick, rightIconLabel }) => (
    <div className="space-y-2">
        <label htmlFor={id} className="block text-sm font-medium text-neutral-900 dark:text-white">
            {label}
        </label>
        <div className="group relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-500 transition-colors group-focus-within:text-primary dark:text-neutral-400">
                {icon}
            </div>
            <input
                id={id}
                type={type}
                value={value}
                name={name}
                autoComplete={autoComplete}
                onChange={onChange}
                placeholder={placeholder}
                className="flex h-12 w-full rounded-lg border border-neutral-200 bg-white py-2 pl-10 pr-11 text-base text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-primary focus:ring-2 focus:ring-primary/25 dark:border-white/15 dark:bg-white/5 dark:text-white dark:placeholder:text-neutral-500 sm:text-sm"
            />
            {rightIcon && (
                <button
                    type="button"
                    aria-label={rightIconLabel}
                    onClick={onRightIconClick}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 transition-colors hover:text-neutral-900 focus:outline-none dark:text-neutral-400 dark:hover:text-white"
                >
                    {rightIcon}
                </button>
            )}
        </div>
    </div>
);

export const AuthDivider: React.FC = () => (
    <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-neutral-200 dark:border-white/10" />
        </div>
        <div className="relative flex justify-center text-xs font-medium uppercase">
            <span className="bg-white px-3 text-neutral-500 dark:bg-neutral-950 dark:text-neutral-400">
                Or
            </span>
        </div>
    </div>
);
