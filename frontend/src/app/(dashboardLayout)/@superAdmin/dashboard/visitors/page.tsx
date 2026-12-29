import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Eye, Globe, MonitorSmartphone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CardsSkeleton, EmptyState, ErrorState, ListSkeleton } from "@/components/orders/order-ui";
import { dashboardService } from "@/service/dashboard.service";

export const metadata: Metadata = {
    title: "Admin — Visitors",
    description: "Daily website visitors on Opperd.",
};

interface DailyPoint {
    date: string;
    visits: number;
    uniqueVisitors: number;
}

interface VisitorsData {
    days: number;
    today: { date: string; visits: number; uniqueVisitors: number };
    range: { visits: number; uniqueVisitors: number };
    totalVisits: number;
    totalUniqueVisitors: number;
    daily: DailyPoint[];
    topPages: { path: string; visits: number }[];
    topCountries: { country: string; visits: number }[];
    devices: { device: string; visits: number }[];
}

function StatCard({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
    return (
        <Card>
            <CardContent className="flex flex-col gap-1">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-9 sm:w-9">{icon}</div>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
                <p className="text-lg font-semibold tracking-tight break-words sm:text-2xl">{value}</p>
                <p className="text-xs text-muted-foreground">{hint}</p>
            </CardContent>
        </Card>
    );
}

// Daily bar chart: prottek diner unique visitor, shadcn card-er bhitore
// halka CSS bar diye — alada chart library lage na.
function DailyChart({ daily }: { daily: DailyPoint[] }) {
    const max = Math.max(...daily.map((d) => d.uniqueVisitors), 1);
    return (
        <div>
            <div className="flex h-44 items-end gap-1 sm:gap-1.5" role="img" aria-label="Daily unique visitors chart">
                {daily.map((day) => (
                    <div key={day.date} className="group relative flex flex-1 flex-col items-center justify-end self-stretch">
                        <div
                            className="w-full min-w-1 rounded-t bg-primary/80 transition-colors group-hover:bg-primary"
                            style={{ height: `${Math.max((day.uniqueVisitors / max) * 100, day.uniqueVisitors > 0 ? 4 : 1)}%` }}
                            title={`${day.date}: ${day.uniqueVisitors} visitors, ${day.visits} visits`}
                        />
                    </div>
                ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                <span>{daily[0]?.date}</span>
                <span>{daily[daily.length - 1]?.date} (today)</span>
            </div>
            <div className="mt-4 -mx-4 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[320px] text-sm">
                    <thead>
                        <tr className="text-left text-muted-foreground">
                            <th className="py-1 pr-3 font-medium">Date</th>
                            <th className="py-1 pr-3 font-medium">Visitors</th>
                            <th className="py-1 font-medium">Page visits</th>
                        </tr>
                    </thead>
                    <tbody>
                        {[...daily].reverse().slice(0, 7).map((day) => (
                            <tr key={day.date} className="border-t border-border/60">
                                <td className="py-1.5 pr-3 whitespace-nowrap">{day.date}</td>
                                <td className="py-1.5 pr-3 font-medium">{day.uniqueVisitors}</td>
                                <td className="py-1.5">{day.visits}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function RankList({ items, emptyText }: { items: { label: string; visits: number }[]; emptyText: string }) {
    if (items.length === 0) {
        return <p className="text-sm text-muted-foreground">{emptyText}</p>;
    }
    const max = Math.max(...items.map((i) => i.visits), 1);
    return (
        <ul className="flex flex-col gap-2.5">
            {items.map((item) => (
                <li key={item.label}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate">{item.label}</span>
                        <span className="font-medium">{item.visits}</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary/70" style={{ width: `${(item.visits / max) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}

async function VisitorsContent({ days }: { days: 7 | 30 }) {
    const res = await dashboardService.getVisitors(days);

    if (res.error || !res.data) {
        return (
            <ErrorState
                message={res.error ?? "Visitors data could not be loaded."}
                showLogin={res.status === 401}
            />
        );
    }

    const data = res.data as VisitorsData;

    if (data.totalVisits === 0) {
        return (
            <EmptyState
                title="No visitors yet"
                message="Daily visitor counts will appear here once people start visiting the website."
            />
        );
    }

    return (
        <div className="flex flex-col gap-4 sm:gap-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <StatCard
                    icon={<Users className="h-5 w-5" />}
                    label="Today's visitors"
                    value={String(data.today.uniqueVisitors)}
                    hint={`${data.today.visits} page visits today`}
                />
                <StatCard
                    icon={<Eye className="h-5 w-5" />}
                    label={`Visitors (last ${data.days} days)`}
                    value={String(data.range.uniqueVisitors)}
                    hint={`${data.range.visits} page visits`}
                />
                <StatCard
                    icon={<Globe className="h-5 w-5" />}
                    label="Total visitors"
                    value={String(data.totalUniqueVisitors)}
                    hint="All time unique visitors"
                />
                <StatCard
                    icon={<MonitorSmartphone className="h-5 w-5" />}
                    label="Total page visits"
                    value={String(data.totalVisits)}
                    hint="All time page views"
                />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Daily visitors — last {data.days} days</CardTitle>
                </CardHeader>
                <CardContent>
                    <DailyChart daily={data.daily} />
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle>Top pages</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RankList
                            items={data.topPages.map((p) => ({ label: p.path, visits: p.visits }))}
                            emptyText="No page data yet."
                        />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Top countries</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RankList
                            items={data.topCountries.map((c) => ({ label: c.country, visits: c.visits }))}
                            emptyText="No country data yet."
                        />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Devices</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RankList
                            items={data.devices.map((d) => ({
                                label: d.device.charAt(0).toUpperCase() + d.device.slice(1),
                                visits: d.visits,
                            }))}
                            emptyText="No device data yet."
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{ days?: string }>;
}) {
    const params = await searchParams;
    const days: 7 | 30 = params.days === "7" ? 7 : 30;

    return (
        <main className="mx-auto w-full max-w-[100rem] px-3 py-6 sm:px-5 sm:py-8 lg:px-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
                <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Visitors</h1>
                <div className="flex gap-2">
                    <Button asChild variant={days === 7 ? "default" : "outline"} className="h-10 px-4 sm:h-9">
                        <Link href="/dashboard/visitors?days=7" aria-current={days === 7 ? "page" : undefined}>7 days</Link>
                    </Button>
                    <Button asChild variant={days === 30 ? "default" : "outline"} className="h-10 px-4 sm:h-9">
                        <Link href="/dashboard/visitors?days=30" aria-current={days === 30 ? "page" : undefined}>30 days</Link>
                    </Button>
                </div>
            </div>
            <Suspense
                fallback={
                    <div className="flex flex-col gap-4 sm:gap-6">
                        <CardsSkeleton cards={4} />
                        <ListSkeleton rows={5} />
                    </div>
                }>
                <VisitorsContent days={days} />
            </Suspense>
        </main>
    );
}
