"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export default function GoogleProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    // Client ID na thakle provider bosai na — Google button tokhon
    // disabled obosthay clear message dekhabe (fake login noy).
    if (!GOOGLE_CLIENT_ID) {
        return <>{children}</>;
    }
    return (
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            {children}
        </GoogleOAuthProvider>
    );
}
