import type { Metadata } from "next";

import RegisterForm from "@/components/modules/auth/JoinForm/JoinForm";

export default function page() {
    return (
        <div>
            <RegisterForm />
        </div>
    )
}


export const metadata: Metadata = {
    title: "Join Opperd",
    description: "Create your Opperd account and start buying and selling second-hand products.",
};
