"use client";

// Server component thekeo location currency-te price dekhanor jonno.
import { formatDisplayPrice, useCurrencyVersion } from "@/lib/currency";

export default function Price({
    amount,
    currency,
    fallbackCurrency = "BDT",
}: {
    amount: number;
    currency?: string | null;
    fallbackCurrency?: string;
}) {
    useCurrencyVersion();
    return <>{formatDisplayPrice(amount, currency, fallbackCurrency)}</>;
}
