import { prisma } from "../../database/prisma";

interface TrackVisitInput {
  visitorId: string;
  path: string;
  country?: string;
  city?: string;
  device?: string;
}

// Page visit record: anonymous, personal data chara.
const trackVisit = async (input: TrackVisitInput) => {
  await prisma.pageVisit.create({
    data: {
      visitorId: input.visitorId,
      path: input.path,
      country: input.country || null,
      city: input.city || null,
      device: input.device || null,
    },
  });
  return { tracked: true };
};

// UTC date key (YYYY-MM-DD) — daily aggregation ei key diyei hoy.
const dayKey = (date: Date) => date.toISOString().slice(0, 10);

const startOfUtcDay = (date: Date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

// Admin visitors analytics: ajker visitor, daily chart (7/30 din),
// total visits, unique visitors, top pages, top countries, device split.
const getVisitorsAnalytics = async (query: Record<string, unknown> = {}) => {
  const days = query.days === "7" ? 7 : 30;
  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const rangeStart = new Date(todayStart.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

  const [rangeVisits, totalVisits, uniqueVisitorsRaw, todayUniqueRaw] =
    await Promise.all([
      prisma.pageVisit.findMany({
        where: { createdAt: { gte: rangeStart } },
        select: { visitorId: true, path: true, country: true, device: true, createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.pageVisit.count(),
      prisma.pageVisit.findMany({
        distinct: ["visitorId"],
        select: { visitorId: true },
      }),
      prisma.pageVisit.findMany({
        where: { createdAt: { gte: todayStart } },
        distinct: ["visitorId"],
        select: { visitorId: true },
      }),
    ]);

  // Daily series: prottek diner visits + unique visitors, khali din 0.
  const dailyMap = new Map<string, { visits: number; visitors: Set<string> }>();
  for (let i = 0; i < days; i++) {
    const d = new Date(rangeStart.getTime() + i * 24 * 60 * 60 * 1000);
    dailyMap.set(dayKey(d), { visits: 0, visitors: new Set() });
  }
  const pageMap = new Map<string, number>();
  const countryMap = new Map<string, number>();
  const deviceMap = new Map<string, number>();

  for (const visit of rangeVisits) {
    const entry = dailyMap.get(dayKey(visit.createdAt));
    if (entry) {
      entry.visits += 1;
      entry.visitors.add(visit.visitorId);
    }
    pageMap.set(visit.path, (pageMap.get(visit.path) ?? 0) + 1);
    if (visit.country) {
      countryMap.set(visit.country, (countryMap.get(visit.country) ?? 0) + 1);
    }
    if (visit.device) {
      deviceMap.set(visit.device, (deviceMap.get(visit.device) ?? 0) + 1);
    }
  }

  const daily = [...dailyMap.entries()].map(([date, entry]) => ({
    date,
    visits: entry.visits,
    uniqueVisitors: entry.visitors.size,
  }));

  const top = (map: Map<string, number>, key: string) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, visits]) => ({ [key]: name, visits }));

  const today = daily[daily.length - 1];

  return {
    days,
    today: {
      date: dayKey(now),
      visits: today?.visits ?? 0,
      uniqueVisitors: todayUniqueRaw.length,
    },
    range: {
      visits: rangeVisits.length,
      uniqueVisitors: new Set(rangeVisits.map((v) => v.visitorId)).size,
    },
    totalVisits,
    totalUniqueVisitors: uniqueVisitorsRaw.length,
    daily,
    topPages: top(pageMap, "path"),
    topCountries: top(countryMap, "country"),
    devices: top(deviceMap, "device"),
  };
};

export const analyticsService = {
  trackVisit,
  getVisitorsAnalytics,
};
