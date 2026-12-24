import type { Metadata } from "next";

import LoginForm from '@/components/modules/auth/LoginForm/LoginForm'
import React from 'react'

export default function page() {
    return (
        <div>
            <LoginForm key={1} />
        </div>
    )
}


export const metadata: Metadata = {
    title: "Login",
    description: "Login to your Opperd account to buy and sell second-hand products.",
};
