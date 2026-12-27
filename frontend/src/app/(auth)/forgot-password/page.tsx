import type { Metadata } from "next";

import ForgotPasswordForm from '@/components/modules/auth/ForgotPasswordForm/ForgotPasswordForm'

export default function page() {
    return (
        <div>
            <ForgotPasswordForm />
        </div>
    )
}


export const metadata: Metadata = {
    title: "Forgot password",
    description: "Reset your Opperd account password.",
    robots: { index: false, follow: false },
};
