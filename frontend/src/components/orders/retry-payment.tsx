"use client";

import { useState } from "react";
import { BkashIcon, CardBrandIcons, StripeIcon } from "@/components/payment/payment-icons";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { retryPayment } from "@/components/actions/order.action";
import { Button } from "@/components/ui/button";
import type { PaymentMethodChoice } from "@/types/order.type";

/** Unpaid order er payment abar start korar button (bKash ba Stripe) */
export function RetryPayment({ orderId }: { orderId: string }) {
    const [payingWith, setPayingWith] = useState<PaymentMethodChoice | null>(null);

    const pay = async (method: PaymentMethodChoice) => {
        if (payingWith) return;
        setPayingWith(method);
        try {
            const result = await retryPayment(orderId, method);
            if (result.success && result.redirectUrl) {
                window.location.href = result.redirectUrl;
                return;
            }
            toast.error(result.error || "Could not start the payment. Please try again.");
        } catch {
            toast.error("Something went wrong. Please try again.");
        } finally {
            setPayingWith(null);
        }
    };

    return (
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
                Pay with bKash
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
                    Pay with Stripe
                </Button>
                <CardBrandIcons className="justify-center" />
            </div>
        </div>
    );
}
