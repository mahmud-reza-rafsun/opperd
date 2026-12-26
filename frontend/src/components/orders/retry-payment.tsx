"use client";

import { useState } from "react";
import { BkashIcon, CardBrandIcons, StripeIcon } from "@/components/payment/payment-icons";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { retryPayment } from "@/components/actions/order.action";
import { Button } from "@/components/ui/button";
import type { PaymentMethodChoice } from "@/types/order.type";
import { useSelectedLocation } from "@/hooks/useSelectedLocation";
import {
    stripeChargeCurrency,
    convertAmount,
    formatCurrencyAmount,
    useCurrencyVersion,
    useDisplayCurrency,
} from "@/lib/currency";

/** Unpaid order er payment abar start korar button (bKash ba Stripe) */
export function RetryPayment({
    orderId,
    currency,
    total,
    chargedAmount,
    chargedCurrency,
}: {
    orderId: string;
    currency?: string;
    total?: number;
    chargedAmount?: number;
    chargedCurrency?: string;
}) {
    useCurrencyVersion();
    const displayCurrency = useDisplayCurrency((state) => state.code);
    const selectedLocation = useSelectedLocation((state) => state.selected);
    const [payingWith, setPayingWith] = useState<PaymentMethodChoice | null>(null);
    const [error, setError] = useState<string | null>(null);
    // Sob option khola: bKash -> converted BDT, Stripe -> buyer
    // currency (BDT hole USD). Lock kora amount oi method-er jonno
    // exact, onno method-er ta convert kore dekhano.
    const buyerCurrency = displayCurrency ?? (currency || "").toUpperCase();
    const stripeCurrency = buyerCurrency ? stripeChargeCurrency(buyerCurrency) : null;
    const bkashAmount =
        chargedCurrency?.toUpperCase() === "BDT" && chargedAmount
            ? chargedAmount
            : total && currency
              ? convertAmount(total, currency, "BDT")
              : null;
    const stripeAmount =
        chargedCurrency && stripeCurrency && chargedCurrency.toUpperCase() === stripeCurrency && chargedAmount
            ? chargedAmount
            : total && currency && stripeCurrency
              ? convertAmount(total, currency, stripeCurrency)
              : null;
    const bkashLabel =
        bkashAmount !== null && bkashAmount !== undefined
            ? formatCurrencyAmount(Math.round(bkashAmount), "BDT")
            : null;
    const stripeLabel =
        stripeAmount !== null && stripeAmount !== undefined && stripeCurrency
            ? formatCurrencyAmount(stripeAmount, stripeCurrency)
            : null;

    const pay = async (method: PaymentMethodChoice) => {
        if (payingWith) return;
        setError(null);
        setPayingWith(method);
        try {
            const result = await retryPayment(orderId, method, selectedLocation?.countryCode);
            if (result.success && result.redirectUrl) {
                window.location.href = result.redirectUrl;
                return;
            }
            const message =
                result.error || "Could not start the payment. Please try again.";
            setError(message);
            toast.error(message);
        } catch {
            const message = "Something went wrong. Please try again.";
            setError(message);
            toast.error(message);
        } finally {
            setPayingWith(null);
        }
    };

    return (
        <div>
        <div className="flex flex-col gap-2 sm:flex-row">
            <Button
                className="h-11 flex-1 sm:h-10"
                disabled={payingWith !== null}
                onClick={() => pay("BKASH")}>
                {payingWith === "BKASH" ? (
                    <Skeleton className="h-4 w-10" />
                ) : (
                    <BkashIcon className="h-6 [&>svg]:brightness-0 [&>svg]:invert" />
                )}
                Pay{bkashLabel ? ` ${bkashLabel}` : ""} with bKash
            </Button>
            <div className="flex flex-1 flex-col gap-1.5">
                <Button
                    variant="outline"
                    className="h-11 w-full sm:h-10"
                    disabled={payingWith !== null}
                    onClick={() => pay("STRIPE")}>
                    {payingWith === "STRIPE" ? (
                        <Skeleton className="h-4 w-10" />
                    ) : (
                        <StripeIcon className="h-6" />
                    )}
                    Pay{stripeLabel ? ` ${stripeLabel}` : ""} with Stripe
                </Button>
                <CardBrandIcons className="justify-center" />
            </div>
        </div>
        {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm break-words text-destructive">
                {error}
            </p>
        )}
        </div>
    );
}
