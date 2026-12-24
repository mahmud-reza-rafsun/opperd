'use client'
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useState, useRef } from 'react';
import { toast } from 'sonner';
import { LoginAction } from '../actions/LoginAction';
import GoogleButton from '../GoogleButton';
import { Button } from '@/components/ui/button';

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

const FloatingLabelInput: React.FC<{
    id: string;
    type: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder: string;
    icon: React.ReactNode;
    rightIcon?: React.ReactNode;
    onRightIconClick?: () => void;
}> = ({ id, type, value, onChange, placeholder, icon, rightIcon, onRightIconClick }) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
        <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500 dark:text-neutral-400 transition-colors group-focus-within:text-neutral-900 dark:group-focus-within:text-white">
                {icon}
            </div>
            <input
                id={id}
                type={type}
                value={value}
                onChange={onChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                className="flex h-11 w-full rounded-md border border-neutral-200 bg-white text-neutral-900 dark:border-white/15 dark:bg-white/5 dark:text-white pl-10 pr-11 py-2 text-base sm:text-sm ring-offset-white dark:ring-offset-neutral-950 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/30 dark:focus-visible:ring-white/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 peer placeholder-transparent"
                placeholder={placeholder}
            />
            <label
                htmlFor={id}
                className={`absolute left-10 transition-all duration-200 pointer-events-none text-sm font-medium ${isFocused || value
                    ? '-top-2 text-xs bg-white dark:bg-neutral-950 px-2 text-neutral-900 dark:text-white rounded-sm'
                    : 'top-3 text-neutral-500 dark:text-neutral-400'
                    }`}
            >
                {placeholder}
            </label>
            {rightIcon && (
                <button
                    type="button"
                    onClick={onRightIconClick}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors focus:outline-none focus:text-neutral-900 dark:focus:text-white"
                >
                    {rightIcon}
                </button>
            )}
        </div>
    );
};

const LoginForm: React.FC = () => {
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [formError, setFormError] = useState<string>('');
    const router = useRouter();
    const searchParams = useSearchParams();
    const cardRef = useRef<HTMLDivElement>(null);
    // ?redirect=/sell — shudhu nijer site-er path-i allow kori.
    // Redirect na thakle role onujayi dashboard: admin hole admin
    // dashboard, customer hole user dashboard (ek-i /dashboard route,
    // layout/navigation role diye alada hoy).
    const redirectParam = searchParams.get('redirect') || '';
    const redirectTo =
        redirectParam.startsWith('/') && !redirectParam.startsWith('//')
            ? redirectParam
            : '/dashboard';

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
                router.push(redirectTo);
                router.refresh();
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
        <>
            <div className="fixed inset-0 z-40 flex overflow-y-auto p-4 pt-20 sm:p-6 sm:pt-24 bg-white dark:bg-neutral-950 scrollbar-none [&::-webkit-scrollbar]:hidden">
                <div className="w-full max-w-sm relative m-auto">
                    <div
                        ref={cardRef}
                        className="relative bg-white dark:bg-neutral-950 border border-neutral-200/80 dark:border-white/10 rounded-lg p-5 transition-all sm:p-6 duration-200"
                    >
                        <div className="flex flex-col space-y-2 text-center mb-6">
                            <h1 className="text-2xl font-semibold tracking-tight text-neutral-950 dark:text-white">
                                Welcome back
                            </h1>
                            <p className="text-sm text-neutral-600 dark:text-neutral-300">
                                Enter your credentials to Login
                            </p>
                        </div>

                        {redirectTo === '/sell' && (
                            <p role="status" className="mb-6 rounded-md border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200">
                                You need an account to sell a product. Log in or create
                                your account first — after that you can post your product
                                for sale. You will be taken to the sell page right after.
                            </p>
                        )}

                        <GoogleButton redirectTo={redirectTo} />

                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                                <span className="w-full border-t border-neutral-200 dark:border-white/10" />
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="bg-white dark:bg-neutral-950 px-2 text-neutral-500 dark:text-neutral-400">
                                    Or
                                </span>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} noValidate className="space-y-4">
                            <div className="space-y-2">
                                <FloatingLabelInput
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Email"
                                    icon={<MailIcon />}
                                />
                            </div>

                            <div className="space-y-2">
                                <FloatingLabelInput
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Password"
                                    icon={<LockIcon />}
                                    rightIcon={showPassword ? <EyeOffIcon /> : <EyeIcon />}
                                    onRightIconClick={togglePasswordVisibility}
                                />
                            </div>

                            <div className='flex justify-end text-xs'>
                                <Link
                                    href="/forgot-password"
                                    className="block py-1 text-neutral-900 dark:text-white underline underline-offset-4 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
                                >
                                    Forgot your password?
                                </Link>
                            </div>

                            {formError && (
                                <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm break-words text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                                    {formError}
                                </p>
                            )}
                            <Button
                                variant={"default"}
                                type="submit"
                                disabled={isLoading}
                                className="inline-flex h-11 w-full cursor-pointer sm:h-10 items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm text-white bg-blue-500 hover:bg-blue-500/90 font-semibold"
                            >
                                {isLoading ? "Signing In..." : "Sign In"}
                            </Button>
                        </form>

                        <div className="mt-6 space-y-2 text-center text-sm">
                            <p className="text-neutral-600 dark:text-neutral-300">
                                Don&apos;t have an account?{' '}
                                <Link
                                    href={redirectParam ? `/join?redirect=${encodeURIComponent(redirectTo)}` : '/join'}
                                    className="text-neutral-900 dark:text-white underline underline-offset-4 hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
                                >
                                    Create account
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div >
        </>
    );
};

export default LoginForm;
