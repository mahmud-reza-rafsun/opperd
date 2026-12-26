'use client';

import { CredentialResponse, GoogleLogin } from '@react-oauth/google';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { googleLoginAction } from './auth-client';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

const GoogleIcon: React.FC = () => (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
);

// Facebook/Instagram in-app browser Google OAuth block kore —
// sekhane click e kichui hoy na, tai agei clear message.
function isInAppBrowser() {
    if (typeof navigator === 'undefined') return false;
    return /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger/i.test(navigator.userAgent);
}

// NEXT_PUBLIC_GOOGLE_CLIENT_ID thakle real Google login, na thakle
// disabled button + clear message. Kokhonoi fake success noy.
// Age invisible overlay-r bhitore Google button chilo — mobile e
// GIS script load na hole click e kichui hoto na, error-o dekhato na.
// Ekhon asol Google button-tai visible, load fail hole message + retry.
export default function GoogleButton({ redirectTo = '/' }: { redirectTo?: string }) {
    const wrapRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [scriptFailed, setScriptFailed] = useState(false);
    const [inApp] = useState(isInAppBrowser);

    useEffect(() => {
        const el = wrapRef.current;
        if (!el) return;
        const update = () => setWidth(Math.min(Math.floor(el.offsetWidth), 400));
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    // GIS script load hoye button iframe bosheche kina check —
    // na bosle chupchap dead button na rekhe clear message.
    useEffect(() => {
        if (!GOOGLE_CLIENT_ID || inApp || width === 0) return;
        const timer = setTimeout(() => {
            const iframe = wrapRef.current?.querySelector('iframe');
            if (!iframe) setScriptFailed(true);
        }, 6000);
        return () => clearTimeout(timer);
    }, [width, inApp]);

    const handleSuccess = async (credentialResponse: CredentialResponse) => {
        setError('');
        const idToken = credentialResponse.credential;
        if (!idToken) {
            setError('Google sign-in failed. Please try again.');
            return;
        }
        setIsLoading(true);
        try {
            const result = await googleLoginAction(idToken);
            if (!result.success) {
                setError(result.message || 'Google login failed');
                return;
            }
            toast.success('Logged in successfully!');
            window.location.assign(redirectTo);
        } catch {
            setError('Google login failed. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    if (!GOOGLE_CLIENT_ID) {
        return (
            <div className="w-full">
                <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white"
                >
                    <GoogleIcon />
                    Continue with Google
                </button>
                <p className="mt-2 text-center text-xs text-neutral-500 dark:text-neutral-400">
                    Google sign-in is not configured yet. Please use email and password.
                </p>
            </div>
        );
    }

    if (inApp) {
        return (
            <div className="w-full">
                <button
                    type="button"
                    onClick={() => setError('Google sign-in does not work inside Facebook/Instagram browser. Please open opperd.com in Chrome and try again.')}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 dark:border-white/15 dark:bg-white/5 dark:text-white"
                >
                    <GoogleIcon />
                    Continue with Google
                </button>
                {error && (
                    <p role="alert" className="mt-2 text-center text-xs text-red-500">
                        {error}
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="w-full" data-no-translate>
            <div
                ref={wrapRef}
                className="flex min-h-12 w-full items-center justify-center [&_iframe]:max-w-full"
            >
                {isLoading ? (
                    <span className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-900 dark:border-white/15 dark:bg-white/5 dark:text-white">
                        <GoogleIcon />
                        Signing in...
                    </span>
                ) : width > 0 && !scriptFailed ? (
                    <GoogleLogin
                        onSuccess={handleSuccess}
                        onError={() =>
                            setError(
                                'Google sign-in could not open. Allow popups for this site, or open opperd.com in Chrome and try again.'
                            )
                        }
                        theme="outline"
                        size="large"
                        width={width}
                        text="continue_with"
                        shape="rectangular"
                        ux_mode="popup"
                        useOneTap={false}
                    />
                ) : (
                    <span className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-500 dark:border-white/15 dark:bg-white/5 dark:text-neutral-400">
                        <GoogleIcon />
                        Continue with Google
                    </span>
                )}
            </div>
            {scriptFailed && (
                <p role="alert" className="mt-2 text-center text-xs text-red-500">
                    Google sign-in could not load on this device.{' '}
                    <button
                        type="button"
                        className="font-medium underline"
                        onClick={() => window.location.reload()}
                    >
                        Tap to retry
                    </button>{' '}
                    or use email and password.
                </p>
            )}
            {error && (
                <p role="alert" className="mt-2 text-center text-xs text-red-500">
                    {error}
                </p>
            )}
        </div>
    );
}
