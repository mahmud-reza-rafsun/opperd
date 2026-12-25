import type { SellerPayload } from "@/types/seller.type";

// Auth client-side API call diye hoy (Server Action na):
// deploy bodlale purono page thekeo login/logout kaj kore.
async function postAuth(action: string, payload?: unknown) {
    try {
        const res = await fetch(`/api/auth/${action}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload ?? {}),
            cache: "no-store",
        });
        const result = await res.json().catch(() => null);
        if (!res.ok || !result || result.success === false) {
            const error = result?.error || result?.message || "Something went wrong.";
            return { success: false as const, error, message: error };
        }
        return { success: true as const, data: result.data };
    } catch (error: any) {
        const message = error?.message || "Something went wrong.";
        return { success: false as const, error: message, message };
    }
}

export async function LoginAction(payload: { email: string; password: string }) {
    return postAuth("login", payload);
}

export async function RegisterAction(payload: {
    name?: string;
    email: string;
    password: string;
    // Seller tab theke signup korle seller object-o jay — backend
    // user-er sathe seller account-o baniye dey.
    seller?: SellerPayload;
}) {
    return postAuth("register", payload);
}

export async function googleLoginAction(idToken: string) {
    return postAuth("google-login", { idToken });
}

export async function VerifyOtpAction(payload: { email: string; otp: string }) {
    return postAuth("verify-email", payload);
}

export async function ResendOtpAction(payload: { email: string }) {
    return postAuth("resend-otp", payload);
}

export async function ForgetPasswordAction(payload: { email: string }) {
    return postAuth("forget-password", payload);
}

export async function ResetPasswordAction(payload: {
    email: string;
    otp: string;
    newPassword: string;
}) {
    return postAuth("reset-password", payload);
}

export async function LogoutAction() {
    return postAuth("logout");
}
