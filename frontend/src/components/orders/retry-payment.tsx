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
    chargeCurrencyForBuyer,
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
    // Buyer-country converted charge: order-e lock thakle setai,
    // na thakle (purono order) ekhonkar location diye convert hobe.
    // BD buyer EUR order-eo bKash BDT, non-BD buyer BDT order-e Stripe.
    const buyerCurrency =
        chargedCurrency?.toUpperCase() ??
        displayCurrency ??
        (currency || "").toUpperCase();
    const chargeCurrency = buyerCurrency
        ? chargeCurrencyForBuyer(buyerCurrency)
        : null;
    const converted =
        chargedAmount ??
        (total && currency && chargeCurrency
            ? convertAmount(total, currency, chargeCurrency)
            : null);
    const chargeLabel =
        converted !== null && converted !== undefined && chargeCurrency
            ? formatCurrencyAmount(
                  chargeCurrency === "BDT" ? Math.round(converted) : converted,
                  chargeCurrency,
              )
            : null;
    const bkashDisabled = buyerCurrency !== "" && buyerCurrency !== "BDT";
    const stripeDisabled = buyerCurrency === "BDT";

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
                disabled={payingWith !== null || bkashDisabled}
                onClick={() => pay("BKASH")}>
                {payingWith === "BKASH" ? (
                    <Skeleton className="h-4 w-10" />
                ) : (
                    <BkashIcon className="h-6 [&>svg]:brightness-0 [&>svg]:invert" />
                )}
                Pay{chargeLabel && !bkashDisabled ? ` ${chargeLabel}` : ""} with bKash
            </Button>
            <div className="flex flex-1 flex-col gap-1.5">
                <Button
                    variant="outline"
                    className="h-11 w-full sm:h-10"
                    disabled={payingWith !== null || stripeDisabled}
                    onClick={() => pay("STRIPE")}>
                    {payingWith === "STRIPE" ? (
                        <Skeleton className="h-4 w-10" />
                    ) : (
                        <StripeIcon className="h-6" />
                    )}
                    Pay{chargeLabel && !stripeDisabled ? ` ${chargeLabel}` : ""} with Stripe
                </Button>
                <CardBrandIcons className="justify-center" />
            </div>
        </div>
        {bkashDisabled && (
            <p className="mt-2 text-xs text-muted-foreground">
                bKash is for Bangladesh (BDT) payment — please pay with Stripe.
            </p>
        )}
        {stripeDisabled && (
            <p className="mt-2 text-xs text-muted-foreground">
                For Bangladesh payment please pay with bKash (BDT).
            </p>
        )}
        {error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm break-words text-destructive">
                {error}
            </p>
        )}
        </div>
    );
}
