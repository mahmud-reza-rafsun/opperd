'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'sonner';
import { RegisterAction } from '../actions/RegisterAction';
import { ResendOtpAction, VerifyOtpAction } from '../actions/OtpActions';
import { Button } from '@/components/ui/button';
import GoogleButton from '../GoogleButton';
import AuthShell, { AuthDivider, AuthField } from '../AuthShell';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

const UserIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
        <circle cx="12" cy="7" r="4"></circle>
    </svg>
);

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

export const GoogleIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
);

const JoinForm: React.FC = () => {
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

    const [step, setStep] = useState<'register' | 'otp'>('register');
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [fullName, setFullName] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [formError, setFormError] = useState<string>('');

    const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
    const [isVerifying, setIsVerifying] = useState<boolean>(false);
    const [resendTimer, setResendTimer] = useState<number>(0);
    const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    useEffect(() => {
        if (step === 'otp') {
            const t = setTimeout(() => otpRefs.current[0]?.focus(), 350);
            return () => clearTimeout(t);
        }
    }, [step]);

    useEffect(() => {
        if (resendTimer <= 0) return;
        const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
        return () => clearTimeout(t);
    }, [resendTimer]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const cleanName = fullName.trim();
        const cleanEmail = email.trim().toLowerCase();
        if (cleanName.length < 2) {
            setFormError('Please enter your full name.');
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setFormError('Please enter a valid email address.');
            return;
        }
        if (password.length < 8) {
            setFormError('Password must be at least 8 characters.');
            return;
        }
        setFormError('');
        setEmail(cleanEmail);
        setIsLoading(true);
        try {
            const result = await RegisterAction({
                name: cleanName,
                email: cleanEmail,
                password,
            });
            if (result?.success) {
                toast.success("OTP sent to your email!");
                setOtp(Array(OTP_LENGTH).fill(''));
                setResendTimer(RESEND_SECONDS);
                setStep('otp');
            } else {
                const message = result?.error || "Registration failed. Please try again.";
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

    const verifyOtp = async (code: string) => {
        if (code.length !== OTP_LENGTH || isVerifying) return;
        setIsVerifying(true);

        try {
            const result = await VerifyOtpAction({ email, otp: code });

            if (result?.success) {
                toast.success("Email verified! Logging you in...");
                router.push(redirectTo);
                router.refresh();
            } else {
                toast.error(result?.error || "Invalid OTP. Please try again.");
                setOtp(Array(OTP_LENGTH).fill(''));
                otpRefs.current[0]?.focus();
            }
        } catch (error: any) {
            toast.error(error?.message || "An unexpected error occurred.");
        } finally {
            setIsVerifying(false);
        }
    };

    const handleOtpChange = (index: number, value: string) => {
        const digit = value.replace(/\D/g, '').slice(-1);
        const next = [...otp];
        next[index] = digit;
        setOtp(next);

        if (digit && index < OTP_LENGTH - 1) {
            otpRefs.current[index + 1]?.focus();
        }

        if (next.every((d) => d !== '')) {
            verifyOtp(next.join(''));
        }
    };

    const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
        if (e.key === 'ArrowLeft' && index > 0) {
            otpRefs.current[index - 1]?.focus();
        }
        if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
            otpRefs.current[index + 1]?.focus();
        }
    };

    const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
        if (!pasted) return;

        const next = Array(OTP_LENGTH).fill('');
        pasted.split('').forEach((d, i) => (next[i] = d));
        setOtp(next);
        otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();

        if (pasted.length === OTP_LENGTH) {
            verifyOtp(pasted);
        }
    };

    const handleResend = async () => {
        if (resendTimer > 0) return;

        try {
            const result = await ResendOtpAction({ email });
            if (result?.success) {
                toast.success("A new OTP has been sent!");
                setResendTimer(RESEND_SECONDS);
                setOtp(Array(OTP_LENGTH).fill(''));
                otpRefs.current[0]?.focus();
            } else {
                toast.error(result?.error || "Could not resend OTP.");
            }
        } catch (error: any) {
            toast.error(error?.message || "An unexpected error occurred.");
        }
    };

    const handleBack = () => {
        setOtp(Array(OTP_LENGTH).fill(''));
        setStep('register');
    };

    return (
        <AuthShell>
            <style>{`
                @keyframes stepInRight {
                    from { opacity: 0; transform: translateX(24px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                @keyframes stepInLeft {
                    from { opacity: 0; transform: translateX(-24px); }
                    to { opacity: 1; transform: translateX(0); }
                }
            `}</style>
            {step === 'register' ? (
                <div key="register" style={{ animation: 'stepInLeft 0.35s ease-out' }}>
                    <div className="mb-8">
                        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">
                            Create your account
                        </h1>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                            Join Opperd to buy quality pre-loved products and
                            sell what you no longer need.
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
                            id="fullName"
                            label="Full Name"
                            type="text"
                            name="fullName"
                            autoComplete="name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your full name"
                            icon={<UserIcon />}
                        />
                        <AuthField
                            id="email"
                            label="Email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            icon={<MailIcon />}
                        />
                        <AuthField
                            id="password"
                            label="Password"
                            type={showPassword ? "text" : "password"}
                            name="password"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            icon={<LockIcon />}
                            rightIcon={showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            onRightIconClick={togglePasswordVisibility}
                            rightIconLabel={showPassword ? "Hide password" : "Show password"}
                        />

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
                            {isLoading ? "Creating Account..." : "Create Account"}
                        </Button>
                    </form>

                    <AuthDivider />

                    <GoogleButton redirectTo={redirectTo} />

                    <p className="mt-8 text-center text-sm text-neutral-600 dark:text-neutral-300">
                        Already have an account?{' '}
                        <Link
                            href={redirectParam ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login'}
                            className="font-medium text-primary transition-colors hover:text-(--brand-700)"
                        >
                            Sign In
                        </Link>
                    </p>
                </div>
            ) : (
                <div key="otp" style={{ animation: 'stepInRight 0.35s ease-out' }}>
                    <div className="mb-8">
                        <h1 className="text-3xl font-semibold tracking-tight text-neutral-950 dark:text-white">
                            Verify your email
                        </h1>
                        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                            We sent a 6-digit code to
                        </p>
                        <p className="mt-1 text-sm font-medium text-neutral-900 break-all dark:text-white">
                            {email}
                        </p>
                    </div>

                    <div className="mb-6 flex justify-between gap-1.5 sm:gap-2">
                        {otp.map((digit, index) => (
                            <input
                                key={index}
                                ref={(el) => {
                                    otpRefs.current[index] = el;
                                }}
                                type="text"
                                inputMode="numeric"
                                autoComplete={index === 0 ? "one-time-code" : "off"}
                                maxLength={1}
                                value={digit}
                                disabled={isVerifying}
                                onChange={(e) => handleOtpChange(index, e.target.value)}
                                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                                onPaste={handleOtpPaste}
                                onFocus={(e) => e.target.select()}
                                className="h-12 w-full min-w-0 rounded-lg border border-neutral-200 bg-white text-center text-lg font-semibold text-neutral-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-white"
                            />
                        ))}
                    </div>

                    <button
                        type="button"
                        disabled={isVerifying || otp.some((d) => d === '')}
                        onClick={() => verifyOtp(otp.join(''))}
                        className="inline-flex h-12 w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-(--brand-700) disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {isVerifying ? "Verifying..." : "Verify & Continue"}
                    </button>

                    <div className="mt-8 flex flex-col items-center gap-2 text-sm">
                        <span className="text-neutral-600 dark:text-neutral-300">
                            Didn&apos;t receive the code?{' '}
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={resendTimer > 0}
                                className="cursor-pointer font-medium text-primary transition-colors hover:text-(--brand-700) disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend"}
                            </button>
                        </span>
                        <button
                            type="button"
                            onClick={handleBack}
                            className="cursor-pointer text-neutral-500 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                        >
                            ← Change email
                        </button>
                    </div>
                </div>
            )}
        </AuthShell>
    );
};

export default JoinForm;
