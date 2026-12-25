import { FestivalTheme, Prisma } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { envVars } from "../../config/env";
import { notifyAllUsers } from "../notification/notification.service";

// Singleton row; na thakle NORMAL default (DB thakle-i eta chole,
// env/DB na thakle app.ts agei clear 503 dey).
const getTheme = async () => {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "site" },
  });
  return {
    festivalTheme: setting?.festivalTheme ?? FestivalTheme.NORMAL,
    bannerText: setting?.bannerText ?? null,
  };
};


const FESTIVAL_NAMES: Record<string, string> = {
  EID: "Eid",
  CHRISTMAS: "Christmas",
  HALLOWEEN: "Halloween",
  BLACK_FRIDAY: "Black Friday",
  CYBER_MONDAY: "Cyber Monday",
  NEW_YEAR: "New Year",
  VALENTINES_DAY: "Valentine's Day",
  EASTER: "Easter",
  RAMADAN: "Ramadan",
  DIWALI: "Diwali",
  BOXING_DAY: "Boxing Day",
  MOTHERS_DAY: "Mother's Day",
  SUMMER_SALE: "Summer Sale",
};

// Festival launch hole sob user-er bell-e notification.
// Ek-i theme abar save korle duplicate hobe na (previous check + dedupeKey).
const notifyFestivalLaunch = async (
  previous: FestivalTheme | undefined,
  next: FestivalTheme | undefined,
  bannerText?: string | null,
) => {
  if (!next || next === FestivalTheme.NORMAL || next === previous) return;
  const name = FESTIVAL_NAMES[next] ?? String(next).split("_").join(" ");
  await notifyAllUsers({
    type: "FESTIVAL_LAUNCH",
    title: `${name} festival is live`,
    message: bannerText?.trim() || `Our ${name} festival offer is now live on Opperd.`,
    link: "/products",
    // Prottek launch alada: theme + somoy, tai pore abar launch holeo asbe.
    dedupeKey: `festival:${next}:${Date.now()}`,
  });
};

const updateTheme = async (payload: {
  festivalTheme: FestivalTheme;
  bannerText?: string | null;
}) => {
  const previous = await prisma.siteSetting.findUnique({
    where: { id: "site" },
    select: { festivalTheme: true },
  });
  const setting = await prisma.siteSetting.upsert({
    where: { id: "site" },
    create: {
      id: "site",
      festivalTheme: payload.festivalTheme,
      bannerText: payload.bannerText ?? null,
    },
    update: {
      festivalTheme: payload.festivalTheme,
      ...(payload.bannerText !== undefined
        ? { bannerText: payload.bannerText }
        : {}),
    },
  });
  await notifyFestivalLaunch(previous?.festivalTheme, setting.festivalTheme, setting.bannerText);
  return {
    festivalTheme: setting.festivalTheme,
    bannerText: setting.bannerText,
  };
};

// --- Admin site settings (naam/contact/commission/delivery) ---

// Row na thakle ba DB-te notun column migration ekhono na holeo
// public site jeno na vange: default (commission env theke, delivery 0).
const defaultSiteSettings = () => ({
  siteName: "Opperd",
  contactEmail: null as string | null,
  contactPhone: null as string | null,
  commissionPercent: envVars.PLATFORM_COMMISSION_PERCENT,
  deliveryCharge: 0,
  festivalTheme: FestivalTheme.NORMAL,
  bannerText: null as string | null,
});

const serializeSiteSettings = (
  setting: Awaited<ReturnType<typeof prisma.siteSetting.findUnique>>,
) => {
  if (!setting) return defaultSiteSettings();
  return {
    siteName: setting.siteName || "Opperd",
    contactEmail: setting.contactEmail,
    contactPhone: setting.contactPhone,
    // DB-te commission set na thakle env-er tai cholbe
    commissionPercent:
      setting.commissionPercent !== null
        ? Number(setting.commissionPercent)
        : envVars.PLATFORM_COMMISSION_PERCENT,
    deliveryCharge: Number(setting.deliveryCharge),
    festivalTheme: setting.festivalTheme,
    bannerText: setting.bannerText,
  };
};

const getSiteSettings = async () => {
  try {
    const setting = await prisma.siteSetting.findUnique({
      where: { id: "site" },
    });
    return serializeSiteSettings(setting);
  } catch (error) {
    console.warn("[site-settings] Falling back to defaults:", error);
    return defaultSiteSettings();
  }
};

export interface IUpdateSiteSettingsPayload {
  siteName?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  commissionPercent?: number | null;
  deliveryCharge?: number;
  festivalTheme?: FestivalTheme;
  bannerText?: string | null;
}

const updateSiteSettings = async (payload: IUpdateSiteSettingsPayload) => {
  const data: Prisma.SiteSettingUpdateInput = {};
  if (payload.siteName !== undefined) data.siteName = payload.siteName.trim();
  if (payload.contactEmail !== undefined)
    data.contactEmail = payload.contactEmail?.trim() || null;
  if (payload.contactPhone !== undefined)
    data.contactPhone = payload.contactPhone?.trim() || null;
  if (payload.commissionPercent !== undefined)
    data.commissionPercent = payload.commissionPercent;
  if (payload.deliveryCharge !== undefined)
    data.deliveryCharge = payload.deliveryCharge;
  if (payload.festivalTheme !== undefined)
    data.festivalTheme = payload.festivalTheme;
  if (payload.bannerText !== undefined)
    data.bannerText = payload.bannerText?.trim() || null;

  const previous = await prisma.siteSetting.findUnique({
    where: { id: "site" },
    select: { festivalTheme: true },
  });
  const setting = await prisma.siteSetting.upsert({
    where: { id: "site" },
    create: {
      id: "site",
      siteName: payload.siteName?.trim() || "Opperd",
      contactEmail: payload.contactEmail?.trim() || null,
      contactPhone: payload.contactPhone?.trim() || null,
      commissionPercent: payload.commissionPercent ?? null,
      deliveryCharge: payload.deliveryCharge ?? 0,
      festivalTheme: payload.festivalTheme ?? FestivalTheme.NORMAL,
      bannerText: payload.bannerText?.trim() || null,
    },
    update: data,
  });
  await notifyFestivalLaunch(previous?.festivalTheme, setting.festivalTheme, setting.bannerText);
  return serializeSiteSettings(setting);
};

/**
 * Order flow-er jonno commission + delivery charge.
 * SiteSetting-e commission thakle seta, na hole env; delivery charge
 * DB theke (default 0). Kono karone query fail korle (jemon migration
 * ekhono apply hoy nai) ager achoron-i thakbe: env commission, delivery 0.
 * Transaction client dile order-er transaction-er vitor thekei pore.
 */
export const getOrderPricing = async (
  client: Prisma.TransactionClient | typeof prisma = prisma,
) => {
  try {
    const setting = await client.siteSetting.findUnique({
      where: { id: "site" },
      select: { commissionPercent: true, deliveryCharge: true },
    });
    return {
      commissionPercent:
        setting?.commissionPercent !== null &&
        setting?.commissionPercent !== undefined
          ? Number(setting.commissionPercent)
          : envVars.PLATFORM_COMMISSION_PERCENT,
      deliveryCharge: new Prisma.Decimal(
        setting?.deliveryCharge ?? 0,
      ).toDecimalPlaces(2),
    };
  } catch (error) {
    console.warn("[site-settings] Order pricing fallback to env:", error);
    return {
      commissionPercent: envVars.PLATFORM_COMMISSION_PERCENT,
      deliveryCharge: new Prisma.Decimal(0),
    };
  }
};

export const siteSettingService = {
  getTheme,
  updateTheme,
  getSiteSettings,
  updateSiteSettings,
  getOrderPricing,
};
