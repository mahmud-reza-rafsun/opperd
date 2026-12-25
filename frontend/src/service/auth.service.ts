import {
    setAccessTokenCookie,
    setBetterAuthSessionCookie,
    setRawCookiesFromResponse,
    setRefreshTokenCookie
}
    from "@/lib/cookie";
import { env } from "@/lib/env";
import { cookies } from "next/headers";
import type { SellerPayload } from "@/types/seller.type";

const AUTH_URL = env.AUTH_URL;

export const authService = {
    // register user
    registerUser: async function ({
        name,
        email,
        password,
        seller,
    }: {
        name: string;
        email: string;
        password: string;
        seller?: SellerPayload;
    }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password, ...(seller ? { seller } : {}) }),
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Registration failed",
                };
            }

            const accessToken = result?.data?.accessToken || result?.accessToken;
            if (accessToken) {
                await setAccessTokenCookie(accessToken);
            }

            const refreshToken = result?.data?.refreshToken || result?.refreshToken;
            if (refreshToken) {
                await setRefreshTokenCookie(refreshToken);
            }

            const sessionToken =
                result?.data?.sessionToken || result?.data?.token || result?.sessionToken;
            if (sessionToken) {
                await setBetterAuthSessionCookie(sessionToken);
            }

            await setRawCookiesFromResponse(res);

            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // email password login
    loginUser: async function ({
        email,
        password,
    }: {
        email: string;
        password: string;
    }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Invalid email or password",
                };
            }

            const accessToken = result?.data?.accessToken || result?.accessToken;
            if (accessToken) {
                await setAccessTokenCookie(accessToken);
            }

            const refreshToken = result?.data?.refreshToken || result?.refreshToken;
            if (refreshToken) {
                await setRefreshTokenCookie(refreshToken);
            }

            const sessionToken =
                result?.data?.sessionToken || result?.data?.token || result?.sessionToken;
            if (sessionToken) {
                await setBetterAuthSessionCookie(sessionToken);
            }

            await setRawCookiesFromResponse(res);

            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // google login
    googleLogin: async function ({ idToken }: { idToken: string }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/google-login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ idToken }),
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Google login failed",
                };
            }

            const accessToken = result?.data?.accessToken || result?.accessToken;
            if (accessToken) {
                await setAccessTokenCookie(accessToken);
            }

            const refreshToken = result?.data?.refreshToken || result?.refreshToken;
            if (refreshToken) {
                await setRefreshTokenCookie(refreshToken);
            }

            const sessionToken =
                result?.data?.sessionToken || result?.data?.token || result?.sessionToken;
            if (sessionToken) {
                await setBetterAuthSessionCookie(sessionToken);
            }

            await setRawCookiesFromResponse(res);

            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // verify otp
    verifyOtp: async function ({
        email,
        otp,
    }: {
        email: string;
        otp: string;
    }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/verify-email`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, otp }),
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Invalid OTP",
                };
            }

            const accessToken = result?.data?.accessToken || result?.accessToken;
            if (accessToken) {
                await setAccessTokenCookie(accessToken);
            }

            const refreshToken = result?.data?.refreshToken || result?.refreshToken;
            if (refreshToken) {
                await setRefreshTokenCookie(refreshToken);
            }

            const sessionToken =
                result?.data?.sessionToken || result?.data?.token || result?.sessionToken;
            if (sessionToken) {
                await setBetterAuthSessionCookie(sessionToken);
            }

            await setRawCookiesFromResponse(res);

            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // resend otp
    resendOtp: async function ({ email }: { email: string }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/resend-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
                cache: "no-store",
            });

            const result = await res.json().catch(() => null);

            if (!res.ok || result?.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Could not resend OTP",
                };
            }

            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },


    // forget password: email-e reset OTP pathano hoy
    forgetPassword: async function ({ email }: { email: string }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/forget-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
                cache: "no-store",
            });
            const result = await res.json().catch(() => null);
            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Could not send reset code",
                };
            }
            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // reset password: OTP verify + notun password ek sathe backend-e jay
    resetPassword: async function ({
        email,
        otp,
        newPassword,
    }: {
        email: string;
        otp: string;
        newPassword: string;
    }) {
        try {
            const res = await fetch(`${AUTH_URL}/api/v1/auth/reset-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, otp, newPassword }),
                cache: "no-store",
            });
            const result = await res.json().catch(() => null);
            if (!res.ok || !result || result.success === false) {
                return {
                    data: null,
                    error: result?.message || result?.error || "Could not reset password",
                };
            }
            return { data: result?.data ?? result, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },

    // logout otp
    logoutUser: async function () {
        try {
            const cookieStore = await cookies();

            await fetch(`${AUTH_URL}/api/v1/auth/logout`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Cookie: cookieStore.toString(),
                },
                cache: "no-store",
            }).catch(() => null);

            return { data: null, error: null };
        } catch (error: any) {
            return { data: null, error: error?.message || "Something went wrong" };
        }
    },
};
