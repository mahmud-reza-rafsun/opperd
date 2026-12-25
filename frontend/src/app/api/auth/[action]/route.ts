import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authService } from "@/service/auth.service";

// Auth Server Action diye na kore stable API route diye kora hoy:
// deploy bodlale purono (stale) page thekeo login/logout kaj kore,
// "Server Action was not found" error ashe na.
// Cookie backend thekei ashe, ekhane frontend domain-e set/clear hoy.

const AUTH_COOKIE_NAMES = [
    "better-auth.session_token",
    "better_auth.session_token",
    "__Secure-better-auth.session_token",
    "accessToken",
    "refreshToken",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(error: string, status = 400) {
    return NextResponse.json({ success: false, error, message: error }, { status });
}

export async function POST(
    req: Request,
    { params }: { params: Promise<{ action: string }> }
) {
    const { action } = await params;
    const body = await req.json().catch(() => ({}));

    try {
        switch (action) {
            case "login": {
                const { email, password } = body || {};
                if (!email || !password) return fail("Email and password are required.");
                const result = await authService.loginUser({ email, password });
                if (!result || result.error) return fail(result?.error || "Failed to login.", 401);
                return NextResponse.json({ success: true, data: result.data });
            }
            case "register": {
                const { name, email, password, seller } = body || {};
                if (!email || !password) return fail("Email and password are required.");
                const result = await authService.registerUser({
                    name: name ?? "",
                    email,
                    password,
                    // Seller signup hole seller object backend porjonto jay.
                    ...(seller && typeof seller === "object" ? { seller } : {}),
                });
                if (!result || result.error) return fail(result?.error || "Failed to register user.");
                return NextResponse.json({ success: true, data: result.data });
            }
            case "google-login": {
                const { idToken } = body || {};
                if (!idToken) return fail("Google idToken not found");
                const result = await authService.googleLogin({ idToken });
                if (!result || result.error) return fail(result?.error || "Google login failed", 401);
                return NextResponse.json({ success: true, data: result.data });
            }
            case "verify-email": {
                const { email, otp } = body || {};
                if (!email || !otp) return fail("Email and OTP are required.");
                const result = await authService.verifyOtp({ email, otp });
                if (!result || result.error) return fail(result?.error || "Invalid OTP.");
                return NextResponse.json({ success: true, data: result.data });
            }
            case "resend-otp": {
                const { email } = body || {};
                if (!email) return fail("Email is required.");
                const result = await authService.resendOtp({ email });
                if (!result || result.error) return fail(result?.error || "Could not resend OTP.");
                return NextResponse.json({ success: true });
            }
            case "forget-password": {
                const email = String(body?.email ?? "").trim().toLowerCase();
                if (!EMAIL_RE.test(email)) return fail("Please enter a valid email address.");
                const result = await authService.forgetPassword({ email });
                if (!result || result.error) return fail(result?.error || "Could not send reset code.");
                return NextResponse.json({ success: true });
            }
            case "reset-password": {
                const email = String(body?.email ?? "").trim().toLowerCase();
                const otp = String(body?.otp ?? "").trim();
                const newPassword = String(body?.newPassword ?? "");
                if (!EMAIL_RE.test(email)) return fail("Please enter a valid email address.");
                if (!/^\d{6}$/.test(otp)) return fail("Please enter the 6-digit code from your email.");
                if (newPassword.length < 8) return fail("Password must be at least 8 characters.");
                const result = await authService.resetPassword({ email, otp, newPassword });
                if (!result || result.error) return fail(result?.error || "Could not reset password.");
                return NextResponse.json({ success: true });
            }
            case "logout": {
                await authService.logoutUser().catch(() => null);
                const cookieStore = await cookies();
                AUTH_COOKIE_NAMES.forEach((name) => cookieStore.delete(name));
                return NextResponse.json({ success: true });
            }
            default:
                return fail("Unknown auth action.", 404);
        }
    } catch (error: any) {
        return fail(error?.message || "Something went wrong.", 500);
    }
}
