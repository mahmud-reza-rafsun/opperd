import type { Metadata } from "next";

import { Suspense } from 'react'
import AuthLoading from "../loading";
import LoginForm from '@/components/modules/auth/LoginForm/LoginForm'

export default function page() {
    return (
        <div>
            <Suspense fallback={<AuthLoading />}>
                <LoginForm />
            </Suspense>
        </div>
    )
}


export const metadata: Metadata = {
    title: "Login",
    description: "Login to your Opperd account to buy and sell second-hand products.",
    robots: { index: false, follow: false },
};
