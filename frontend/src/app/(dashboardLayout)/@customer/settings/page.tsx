import type { Metadata } from "next";
import AccountSettings from "@/components/settings/AccountSettings";

export const metadata: Metadata = {
    title: "Settings — Opperd",
    description: "Edit your profile, privacy, notifications, appearance and security.",
};

export default function Page() {
    return (
        <main className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6 sm:py-8 lg:px-8">
            <h1 className="mb-1 text-xl font-semibold tracking-tight sm:text-2xl">Settings</h1>
            <p className="mb-4 text-sm text-muted-foreground sm:mb-6">
                Your profile, privacy, notifications and account security.
            </p>
            <AccountSettings />
        </main>
    );
}
