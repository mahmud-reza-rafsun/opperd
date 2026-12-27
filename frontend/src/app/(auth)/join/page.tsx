import type { Metadata } from "next";

import { Suspense } from "react";
import AuthLoading from "../loading";
import RegisterForm from "@/components/modules/auth/JoinForm/JoinForm";

export default function page() {
    return (
        <div>
            <Suspense fallback={<AuthLoading />}>
                <RegisterForm />
            </Suspense>
        </div>
    )
}


export const metadata: Metadata = {
    title: "Join Opperd",
    description: "Create your Opperd account and start buying and selling second-hand products.",
    robots: { index: false, follow: false },
};
