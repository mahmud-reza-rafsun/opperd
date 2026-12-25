import { Role } from "@prisma/client";
import { prisma } from "../../database/prisma";

export interface NotificationInput {
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  dedupeKey: string;
}

type NotificationClient = Pick<typeof prisma, "notification">;

// Notification create kokhono main order/payment flow vangbe na:
// dedupeKey unique bole duplicate event-e skipDuplicates diye chupchap bad.
export const createNotifications = async (
  client: NotificationClient,
  inputs: NotificationInput[],
) => {
  const unique = [...new Map(inputs.map((item) => [item.dedupeKey, item])).values()];
  if (!unique.length) return;
  await client.notification.createMany({
    data: unique,
    skipDuplicates: true,
  });
};

export const notifyUsers = async (inputs: NotificationInput[]) => {
  try {
    await createNotifications(prisma, inputs);
  } catch (error) {
    console.error("Notification create failed", error);
  }
};

const getNotifications = async (userId: string, query: Record<string, unknown> = {}) => {
  const rawLimit = Number(query.limit ?? 20);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(50, Math.max(1, Math.floor(rawLimit)))
    : 20;
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        type: true,
        title: true,
        message: true,
        link: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { notifications, unreadCount };
};

const getUnreadCount = async (userId: string) => ({
  unreadCount: await prisma.notification.count({
    where: { userId, readAt: null },
  }),
});

const markRead = async (userId: string, id: string) => {
  const result = await prisma.notification.updateMany({
    where: { id, userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count, ...(await getUnreadCount(userId)) };
};

const markAllRead = async (userId: string) => {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count, unreadCount: 0 };
};

export const notificationService = {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
};

type BroadcastInput = Omit<NotificationInput, "userId" | "dedupeKey"> & {
  dedupeKey: string;
};

// Admin-der bell: purchase, notun product, notun user ityadi.
// Admin id list pray bodlay na: 60s memory cache, prottek order/
// product event-e DB query bache.
let adminIdsCache: { ids: string[]; at: number } | null = null;

const getAdminIds = async (): Promise<string[]> => {
  if (adminIdsCache && Date.now() - adminIdsCache.at < 60_000) {
    return adminIdsCache.ids;
  }
  const admins = await prisma.user.findMany({
    where: {
      role: { in: [Role.SUPER_ADMIN, Role.CX_ADMIN] },
      isDeleted: false,
      deactivatedAt: null,
    },
    select: { id: true },
  });
  adminIdsCache = { ids: admins.map((admin) => admin.id), at: Date.now() };
  return adminIdsCache.ids;
};

export const notifyAdmins = async (input: BroadcastInput) => {
  try {
    const admins = (await getAdminIds()).map((id) => ({ id }));
    await createNotifications(
      prisma,
      admins.map((admin) => ({
        ...input,
        userId: admin.id,
        dedupeKey: `${input.dedupeKey}:admin:${admin.id}`,
      })),
    );
  } catch (error) {
    console.error("Admin notification create failed", error);
  }
};

// Sob active user-er bell: festival launch, coupon ityadi.
// promotionsOnly hole jara promotion notification on rekheche tarai pabe.
export const notifyAllUsers = async (
  input: BroadcastInput,
  options: { promotionsOnly?: boolean } = {},
) => {
  try {
    // Cursor batch: sob user id ekbare memory-te na ene 1000 kore
    // pori ar create kori — user lakh holeo memory flat thake.
    let cursor: string | undefined;
    for (;;) {
      const users = await prisma.user.findMany({
        where: {
          isDeleted: false,
          deactivatedAt: null,
          ...(options.promotionsOnly ? { notifyPromotions: true } : {}),
        },
        select: { id: true },
        orderBy: { id: "asc" },
        take: 1000,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      });
      if (!users.length) break;
      await createNotifications(
        prisma,
        users.map((user) => ({
          ...input,
          userId: user.id,
          dedupeKey: `${input.dedupeKey}:user:${user.id}`,
        })),
      );
      cursor = users[users.length - 1].id;
      if (users.length < 1000) break;
    }
  } catch (error) {
    console.error("Broadcast notification create failed", error);
  }
};
