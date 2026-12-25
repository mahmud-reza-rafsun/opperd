import { Check, RotateCcw, X } from "lucide-react";
import {
    buildTrackingSteps,
    formatDateTime,
    isOrderCancelled,
    prettyStatus,
    TRACKING_STEPS,
    trackingStepIndex,
    type Order,
} from "@/types/order.type";
import { cn } from "@/lib/utils";

type TimelineOrder = Pick<
    Order,
    "status" | "paymentStatus" | "createdAt" | "updatedAt" | "paidAt" | "refundedAt" | "statusHistory"
>;

interface Row {
    key: string;
    label: string;
    description: string;
    state: "done" | "current" | "upcoming" | "cancelled" | "refunded";
    at?: string;
}

// Cancelled/refunded hole joto dhap par hoyeche totoi + alada terminal dhap
function timelineRows(order: TimelineOrder): Row[] {
    const cancelled = isOrderCancelled(order.status);
    const refunded = order.paymentStatus?.toUpperCase() === "REFUNDED";
    const steps = buildTrackingSteps(order);

    if (!cancelled && !refunded) return steps;

    const reached = steps.filter(
        (step) =>
            step.state === "done" ||
            order.statusHistory?.some(
                (event) => event.status.toUpperCase() === step.key,
            ),
    );
    // History chara purono cancelled order-e ontoto placed dhap ta thakuk
    if (reached.length === 0) reached.push(steps[0]);
    const rows: Row[] = reached.map((step) => ({ ...step, state: "done" as const }));
    if (cancelled) {
        rows.push({
            key: "CANCELLED",
            label: prettyStatus(order.status),
            description: "This order will not be delivered.",
            state: "cancelled",
            at:
                order.statusHistory?.find(
                    (event) => event.status.toUpperCase() === order.status.toUpperCase(),
                )?.createdAt ?? order.updatedAt,
        });
    }
    if (refunded) {
        rows.push({
            key: "REFUNDED",
            label: "Refunded",
            description: "Payment was returned to the original payment method.",
            state: "refunded",
            at: order.refundedAt ?? (cancelled ? undefined : order.updatedAt),
        });
    }
    return rows;
}

/**
 * Order tracking timeline — buyer order detail, seller sold order ar
 * admin sob jaygay eki component, tai status sobar kache clear.
 * Halka: shudhu border/text, kono extra library na.
 */
export function OrderTimeline({ order }: { order: TimelineOrder }) {
    const rows = timelineRows(order);

    return (
        <ol aria-label="Order tracking timeline" className="flex flex-col">
            {rows.map((row, index) => {
                const done = row.state === "done";
                const current = row.state === "current";
                const terminal = row.state === "cancelled" || row.state === "refunded";
                const last = index === rows.length - 1;
                return (
                    <li
                        key={row.key}
                        aria-current={current ? "step" : undefined}
                        className="relative flex gap-3 pb-6 last:pb-0 sm:gap-4">
                        {!last ? (
                            <span
                                aria-hidden
                                className={cn(
                                    "absolute top-8 left-4 h-[calc(100%-2rem)] w-px -translate-x-1/2",
                                    done ? "bg-primary" : "bg-border",
                                )}
                            />
                        ) : null}
                        <span
                            aria-hidden
                            className={cn(
                                "z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium",
                                done && "border-primary bg-primary text-primary-foreground",
                                current &&
                                    "border-primary bg-primary/10 text-primary ring-4 ring-primary/15",
                                row.state === "upcoming" &&
                                    "border-border bg-muted text-muted-foreground",
                                terminal &&
                                    "border-destructive bg-destructive/10 text-destructive",
                            )}>
                            {done ? (
                                <Check className="h-4 w-4" />
                            ) : row.state === "cancelled" ? (
                                <X className="h-4 w-4" />
                            ) : row.state === "refunded" ? (
                                <RotateCcw className="h-4 w-4" />
                            ) : (
                                index + 1
                            )}
                        </span>
                        <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-0.5 pt-1">
                            <div className="min-w-0">
                                <p
                                    className={cn(
                                        "font-medium break-words",
                                        row.state === "upcoming" && "text-muted-foreground",
                                        terminal && "text-destructive",
                                    )}>
                                    {row.label}
                                    {current ? (
                                        <span className="ml-2 rounded-full border border-primary/40 px-2 py-0.5 align-middle text-xs font-medium text-primary">
                                            Current
                                        </span>
                                    ) : null}
                                </p>
                                <p className="text-sm break-words text-muted-foreground">
                                    {row.state === "upcoming" ? "Upcoming" : row.description}
                                </p>
                            </div>
                            {row.at ? (
                                <time
                                    dateTime={row.at}
                                    className="shrink-0 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                                    {formatDateTime(row.at)}
                                </time>
                            ) : done || terminal ? (
                                <span className="shrink-0 text-sm text-muted-foreground">—</span>
                            ) : null}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

/**
 * List/table-er jonno chhoto progress: 7 ta segment + "Step x of 7".
 * Buyer list, seller sold order ar admin table-e eki jinish.
 */
export function OrderProgressMini({ order }: { order: TimelineOrder }) {
    const cancelled = isOrderCancelled(order.status);
    const refunded = order.paymentStatus?.toUpperCase() === "REFUNDED";
    const currentIndex = trackingStepIndex(order.status);
    const completed = order.status.toUpperCase() === "COMPLETED";

    if (cancelled || refunded) {
        return (
            <p className="text-xs font-medium whitespace-nowrap text-destructive">
                {cancelled ? prettyStatus(order.status) : "Refunded"}
                {refunded && cancelled ? " · Refunded" : ""}
            </p>
        );
    }

    return (
        <div className="min-w-28">
            <div
                aria-hidden
                className="flex gap-1">
                {TRACKING_STEPS.map((step, index) => (
                    <span
                        key={step.key}
                        className={cn(
                            "h-1.5 flex-1 rounded-full",
                            completed || index <= currentIndex ? "bg-primary" : "bg-border",
                        )}
                    />
                ))}
            </div>
            <p className="mt-1 text-xs whitespace-nowrap text-muted-foreground">
                Step {currentIndex + 1} of {TRACKING_STEPS.length} ·{" "}
                {TRACKING_STEPS[currentIndex].label}
            </p>
        </div>
    );
}
