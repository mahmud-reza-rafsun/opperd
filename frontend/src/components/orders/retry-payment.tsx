"use client";

import { useState } from "react";
import { BkashIcon, CardBrandIcons, StripeIcon } from "@/components/payment/payment-icons";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { retryPayment } from "@/components/actions/order.action";
import { Button } from "@/components/ui/button";
import type { PaymentMethodChoice } from "@/types/order.type";

/** Unpaid order er payment abar start korar button (bKash ba Stripe) */
export function RetryPayment({
    orderId,
    currency,
}: {
    orderId: string;
    currency?: string;
}) {
    const [payingWith, setPayingWith] = useState<PaymentMethodChoice | null>(null);
    const [error, setError] = useState<string | null>(null);
    // Backend: bKash shudhu BDT, Stripe BDT ney na — vul gateway agei bondho.
    const code = (currency || "").toUpperCase();
    const bkashDisabled = code !== "" && code !== "BDT";
    const stripeDisabled = code === "BDT";

    const pay = async (method: PaymentMethodChoice) => {
        if (payingWith) return;
        setError(null);
        setPayingWith(method);
        try {
            const result = await retryPayment(orderId, method);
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
                Pay with bKash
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
                    Pay with Stripe
                </Button>
                <CardBrandIcons className="justify-center" />
            </div>
        </div>
        {bkashDisabled && (
            <p className="mt-2 text-xs text-muted-foreground">
                bKash is only for BDT orders — please pay with Stripe.
            </p>
        )}
        {stripeDisabled && (
            <p className="mt-2 text-xs text-muted-foreground">
                Stripe does not support BDT orders — please pay with bKash.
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
