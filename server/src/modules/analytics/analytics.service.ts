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
// Sob aggregation DB-te SQL diye hoy: age 30 diner sob visit row
// memory-te ene JS-e count hoto — 10k visitor/day hole 300k row,
// admin page khultei server chap kheto. Ekhon result matro koyek row.
const getVisitorsAnalytics = async (query: Record<string, unknown> = {}) => {
  const days = query.days === "7" ? 7 : 30;
  const now = new Date();
  const todayStart = startOfUtcDay(now);
  const rangeStart = new Date(todayStart.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

  type DailyRow = { date: string; visits: number; uniqueVisitors: number };
  type TopRow = { name: string; visits: number };
  type TotalsRow = {
    totalVisits: number;
    totalUniqueVisitors: number;
    rangeVisits: number;
    rangeUniqueVisitors: number;
    todayVisits: number;
    todayUniqueVisitors: number;
  };

  const [dailyRows, totalsRows, topPages, topCountries, devices] =
    await Promise.all([
      prisma.$queryRaw<DailyRow[]>`
        SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') AS date,
               count(*)::int AS visits,
               count(DISTINCT "visitorId")::int AS "uniqueVisitors"
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart}
        GROUP BY 1
        ORDER BY 1`,
      prisma.$queryRaw<TotalsRow[]>`
        SELECT count(*)::int AS "totalVisits",
               count(DISTINCT "visitorId")::int AS "totalUniqueVisitors",
               count(*) FILTER (WHERE "createdAt" >= ${rangeStart})::int AS "rangeVisits",
               count(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${rangeStart})::int AS "rangeUniqueVisitors",
               count(*) FILTER (WHERE "createdAt" >= ${todayStart})::int AS "todayVisits",
               count(DISTINCT "visitorId") FILTER (WHERE "createdAt" >= ${todayStart})::int AS "todayUniqueVisitors"
        FROM "page_visit"`,
      prisma.$queryRaw<TopRow[]>`
        SELECT path AS name, count(*)::int AS visits
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart}
        GROUP BY path ORDER BY visits DESC LIMIT 8`,
      prisma.$queryRaw<TopRow[]>`
        SELECT country AS name, count(*)::int AS visits
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart} AND country IS NOT NULL
        GROUP BY country ORDER BY visits DESC LIMIT 8`,
      prisma.$queryRaw<TopRow[]>`
        SELECT device AS name, count(*)::int AS visits
        FROM "page_visit"
        WHERE "createdAt" >= ${rangeStart} AND device IS NOT NULL
        GROUP BY device ORDER BY visits DESC LIMIT 8`,
    ]);

  // Khali din gula 0 diye bhore daily series banai
  const dailyByDate = new Map(dailyRows.map((row) => [row.date, row]));
  const daily = Array.from({ length: days }, (_, i) => {
    const date = dayKey(new Date(rangeStart.getTime() + i * 24 * 60 * 60 * 1000));
    const row = dailyByDate.get(date);
    return {
      date,
      visits: row?.visits ?? 0,
      uniqueVisitors: row?.uniqueVisitors ?? 0,
    };
  });

  const totals = totalsRows[0] ?? {
    totalVisits: 0,
    totalUniqueVisitors: 0,
    rangeVisits: 0,
    rangeUniqueVisitors: 0,
    todayVisits: 0,
    todayUniqueVisitors: 0,
  };

  return {
    days,
    today: {
      date: dayKey(now),
      visits: totals.todayVisits,
      uniqueVisitors: totals.todayUniqueVisitors,
    },
    range: {
      visits: totals.rangeVisits,
      uniqueVisitors: totals.rangeUniqueVisitors,
    },
    totalVisits: totals.totalVisits,
    totalUniqueVisitors: totals.totalUniqueVisitors,
    daily,
    topPages: topPages.map((row) => ({ path: row.name, visits: row.visits })),
    topCountries: topCountries.map((row) => ({
      country: row.name,
      visits: row.visits,
    })),
    devices: devices.map((row) => ({ device: row.name, visits: row.visits })),
  };
};

export const analyticsService = {
  trackVisit,
  getVisitorsAnalytics,
};
