import { FestivalTheme } from "@prisma/client";
import { prisma } from "../../database/prisma";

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

const updateTheme = async (payload: {
  festivalTheme: FestivalTheme;
  bannerText?: string | null;
}) => {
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
  return {
    festivalTheme: setting.festivalTheme,
    bannerText: setting.bannerText,
  };
};

export const siteSettingService = { getTheme, updateTheme };
