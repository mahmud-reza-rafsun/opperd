'use client'
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { LoginAction } from '../auth-client';
import GoogleButton from '../GoogleButton';
import { Button } from '@/components/ui/button';
import AuthShell, { AuthDivider, AuthField } from '../AuthShell';
import T from '@/components/i18n/T';
import { translate } from '@/hooks/useLanguage';

const MailIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
        <polyline points="22,6 12,13 2,6"></polyline>
    </svg>
);

const LockIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
        <circle cx="12" cy="16" r="1"></circle>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
    </svg>
);

const EyeIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
        <circle cx="12" cy="12" r="3"></circle>
    </svg>
);

const EyeOffIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
        <line x1="1" y1="1" x2="23" y2="23"></line>
    </svg>
);

const LoginForm: React.FC = () => {
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [formError, setFormError] = useState<string>('');
    const router = useRouter();
    const searchParams = useSearchParams();
    // ?redirect=/sell — shudhu nijer site-er path-i allow kori.
    // Redirect na thakle role onujayi dashboard: admin hole admin
    // dashboard, customer hole user dashboard (ek-i /dashboard route,
    // layout/navigation role diye alada hoy).
    const redirectParam = searchParams.get('redirect') || '';
    const redirectTo =
        redirectParam.startsWith('/') && !redirectParam.startsWith('//')
            ? redirectParam
            : '/dashboard';

    // Page khullei backend warm + login-er porer page prefetch —
    // submit-er por wait kom lage.
    useEffect(() => {
        fetch('/api/health', { cache: 'no-store' }).catch(() => null);
        router.prefetch(redirectTo);
    }, [router, redirectTo]);

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const cleanEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setFormError('Please enter a valid email address.');
            return;
        }
        if (!password) {
            setFormError('Please enter your password.');
            return;
        }
        setFormError('');
        setIsLoading(true);
        try {
            const result = await LoginAction({ email: cleanEmail, password });
            if (result?.success) {
                toast.success("Logged in successfully!");
                // Full navigation: router.push + refresh-e navigation
                // cancel hoye login page-ei theke jeto, ar logged-out
                // obosthay prefetch kora /checkout redirect cache theke
                // fire asto. Hard navigation-e cookie shoho fresh load hoy.
                window.location.assign(redirectTo);
            } else {
                const message = result?.error || "Login failed. Please try again.";
                setFormError(message);
                toast.error(message);
            }
        } catch (error: any) {
            const message = error?.message || "An unexpected error occurred.";
            setFormError(message);
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthShell>
            <div className="mb-8">
                <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">
                    <T k="welcomeBack" />
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                    Sign in to your Opperd account to buy and sell
                    second-hand products.
                </p>
            </div>

            {redirectTo === '/sell' && (
                <p role="status" className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
                    You need an account to sell a product. Log in or create
                    your account first — after that you can post your product
                    for sale. You will be taken to the sell page right after.
                </p>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <AuthField
                    id="email"
                    label={translate("email")}
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    icon={<MailIcon />}
                />

                <div>
                    <AuthField
                        id="password"
                        label={translate("password")}
                        type={showPassword ? "text" : "password"}
                        name="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        icon={<LockIcon />}
                        rightIcon={showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        onRightIconClick={togglePasswordVisibility}
                        rightIconLabel={showPassword ? "Hide password" : "Show password"}
                    />
                    <div className="mt-2 flex justify-end text-sm">
                        <Link
                            href="/forgot-password"
                            className="py-1 font-medium text-primary transition-colors hover:text-(--brand-700)"
                        >
                            <T k="forgotPassword" />
                        </Link>
                    </div>
                </div>

                {formError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm break-words text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                        {formError}
                    </p>
                )}
                <Button
                    variant="default"
                    type="submit"
                    disabled={isLoading}
                    className="inline-flex h-12 w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-(--brand-700)"
                >
                    {isLoading ? "Signing In..." : translate("signIn")}
                </Button>
            </form>

            <AuthDivider />

            <GoogleButton redirectTo={redirectTo} />

            <p className="mt-8 text-center text-sm text-neutral-600 dark:text-neutral-300">
                Don&apos;t have an account?{' '}
                <Link
                    href={redirectParam ? `/join?redirect=${encodeURIComponent(redirectTo)}` : '/join'}
                    className="font-medium text-primary transition-colors hover:text-(--brand-700)"
                >
                    <T k="signUp" />
                </Link>
            </p>
        </AuthShell>
    );
};

export default LoginForm;
