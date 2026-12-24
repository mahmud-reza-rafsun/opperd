import type { Metadata } from "next";

import Dashboard from '../../_components/Customer/Dashboard/Dashboard'

export default function page() {
    return (
        <div>
            <Dashboard />
        </div>
    )
}


export const metadata: Metadata = {
    title: "My dashboard",
    description: "Your Opperd dashboard: orders, listings and payments.",
};
