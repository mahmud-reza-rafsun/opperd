import status from "http-status";
import {
  OrderStatus,
  PayoutRequestStatus,
  Prisma,
  ProductStatus,
  SellerEarningStatus,
  SellerKycStatus,
  SellerPayoutMethod,
  SellerStatus,
} from "@prisma/client";
import { prisma } from "../../database/prisma";
import { AppError } from "../../shared/errors/appError";
import { notifyAdmins, notifyUsers } from "../notification/notification.service";

export interface ISellerProfilePayload {
  shopName?: string;
  phone?: string;
  payoutMethod?: string;
  bkashNumber?: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  address?: string;
  city?: string;
  country?: string;
  // NID must — egula chara seller account hobe na
  nidNumber?: string;
  nidCardUrl?: string;
  // Trade license poreo deya jay, kintu Verified Seller hote lagbei
  tradeLicenseNumber?: string;
  tradeLicenseDocUrl?: string;
}

// Faka string ke undefined dhori, jate "  " diye required field faki na jay
const clean = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

// Register-er ageo ei validation chole, jate seller data vul hole
// ordhek account toiri na hoy. Normalized data ferot dey.
export const validateSellerPayload = (payload: ISellerProfilePayload) => {
  const data = {
    shopName: clean(payload?.shopName),
    phone: clean(payload?.phone),
    payoutMethod: clean(payload?.payoutMethod) as SellerPayoutMethod | undefined,
    bkashNumber: clean(payload?.bkashNumber),
    bankName: clean(payload?.bankName),
    bankAccountName: clean(payload?.bankAccountName),
    bankAccountNumber: clean(payload?.bankAccountNumber),
    address: clean(payload?.address),
    city: clean(payload?.city),
    country: clean(payload?.country),
    nidNumber: clean(payload?.nidNumber),
    nidCardUrl: clean(payload?.nidCardUrl),
    tradeLicenseNumber: clean(payload?.tradeLicenseNumber),
    tradeLicenseDocUrl: clean(payload?.tradeLicenseDocUrl),
  };

  if (!data.shopName) {
    throw new AppError(status.BAD_REQUEST, "Shop name is required");
  }
  if (!data.phone) {
    throw new AppError(status.BAD_REQUEST, "Phone number is required");
  }
  if (!data.address) {
    throw new AppError(status.BAD_REQUEST, "Address is required");
  }
  if (!data.nidNumber) {
    throw new AppError(
      status.BAD_REQUEST,
      "NID number is required to create a seller account",
    );
  }
  if (!data.nidCardUrl) {
    throw new AppError(
      status.BAD_REQUEST,
      "NID card image is required to create a seller account",
    );
  }
  // Trade license ekhon na dile account hobe, kintu dile number +
  // document dutai lagbe — ekta diye Verified Seller howa jabe na.
  if (Boolean(data.tradeLicenseNumber) !== Boolean(data.tradeLicenseDocUrl)) {
    throw new AppError(
      status.BAD_REQUEST,
      "Both trade license number and document are required for Verified Seller KYC. You can add them later from seller settings.",
    );
  }
  if (
    data.payoutMethod !== SellerPayoutMethod.BKASH &&
    data.payoutMethod !== SellerPayoutMethod.BANK
  ) {
    throw new AppError(
      status.BAD_REQUEST,
      "Payout method must be BKASH or BANK",
    );
  }
  if (data.payoutMethod === SellerPayoutMethod.BKASH && !data.bkashNumber) {
    throw new AppError(
      status.BAD_REQUEST,
      "bKash number is required for bKash payout",
    );
  }
  if (data.payoutMethod === SellerPayoutMethod.BANK) {
    if (!data.bankName || !data.bankAccountName || !data.bankAccountNumber) {
      throw new AppError(
        status.BAD_REQUEST,
        "Bank name, account name and account number are required for bank payout",
      );
    }
  }

  return data as typeof data & {
    shopName: string;
    phone: string;
    address: string;
    nidNumber: string;
    nidCardUrl: string;
    payoutMethod: SellerPayoutMethod;
  };
};

// Shudhu NID thakle NID_SUBMITTED (trade license baki), dutai
// thakle admin review-er jonno PENDING.
const kycStatusForDocuments = (data: {
  tradeLicenseNumber?: string;
  tradeLicenseDocUrl?: string;
}) =>
  data.tradeLicenseNumber && data.tradeLicenseDocUrl
    ? SellerKycStatus.PENDING
    : SellerKycStatus.NID_SUBMITTED;

const notifySellerCreated = async (userId: string, shopName: string) => {
  await notifyUsers([
    {
      userId,
      type: "SELLER_CREATED",
      title: "Seller account created",
      message: `Your free seller account "${shopName}" is active. You can post products now.`,
      link: "/dashboard/seller",
      dedupeKey: `seller:${userId}:created:seller`,
    },
  ]);
  await notifyAdmins({
    type: "NEW_SELLER",
    title: "New seller",
    message: `A new seller account "${shopName}" was just created.`,
    link: "/sellers",
    dedupeKey: `seller:${userId}:created`,
  });
};

// Seller create: free, auto ACTIVE. Shudhu NID thakle
// NID_SUBMITTED, trade license shoho thakle PENDING review.
export const createSellerProfile = async (
  userId: string,
  payload: ISellerProfilePayload,
) => {
  const data = validateSellerPayload(payload);

  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(status.CONFLICT, "Seller account already exists");
  }

  const profile = await prisma.sellerProfile.create({
    data: {
      userId,
      ...data,
      // Onno method-er purono field jeno na thake
      bkashNumber:
        data.payoutMethod === SellerPayoutMethod.BKASH ? data.bkashNumber : null,
      bankName:
        data.payoutMethod === SellerPayoutMethod.BANK ? data.bankName : null,
      bankAccountName:
        data.payoutMethod === SellerPayoutMethod.BANK
          ? data.bankAccountName
          : null,
      bankAccountNumber:
        data.payoutMethod === SellerPayoutMethod.BANK
          ? data.bankAccountNumber
          : null,
      city: data.city ?? null,
      country: data.country ?? null,
      tradeLicenseNumber: data.tradeLicenseNumber ?? null,
      tradeLicenseDocUrl: data.tradeLicenseDocUrl ?? null,
      status: SellerStatus.ACTIVE,
      kycStatus: kycStatusForDocuments(data),
    },
  });

  await notifySellerCreated(userId, profile.shopName);
  return profile;
};

const getMyProfile = async (userId: string) => {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId },
  });
  return { profile };
};

const updateMyProfile = async (
  userId: string,
  payload: ISellerProfilePayload,
) => {
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
  });
  if (!existing) {
    throw new AppError(status.NOT_FOUND, "Seller account not found");
  }

  // Partial update: ja asheni ta purono value diye puron kore
  // full validation chalai, jate ordhek vul data save na hoy
  const merged: ISellerProfilePayload = {
    shopName: payload?.shopName ?? existing.shopName,
    phone: payload?.phone ?? existing.phone,
    payoutMethod: payload?.payoutMethod ?? existing.payoutMethod,
    bkashNumber: payload?.bkashNumber ?? existing.bkashNumber ?? undefined,
    bankName: payload?.bankName ?? existing.bankName ?? undefined,
    bankAccountName:
      payload?.bankAccountName ?? existing.bankAccountName ?? undefined,
    bankAccountNumber:
      payload?.bankAccountNumber ?? existing.bankAccountNumber ?? undefined,
    address: payload?.address ?? existing.address,
    city: payload?.city ?? existing.city ?? undefined,
    country: payload?.country ?? existing.country ?? undefined,
    nidNumber: payload?.nidNumber ?? existing.nidNumber,
    nidCardUrl: payload?.nidCardUrl ?? existing.nidCardUrl,
    tradeLicenseNumber:
      payload?.tradeLicenseNumber ?? existing.tradeLicenseNumber ?? undefined,
    tradeLicenseDocUrl:
      payload?.tradeLicenseDocUrl ?? existing.tradeLicenseDocUrl ?? undefined,
  };
  const data = validateSellerPayload(merged);

  // Document change hole abar KYC review-e jabe; ek-i value abar
  // pathale VERIFIED status nosto hobe na
  const documentChanged =
    data.nidNumber !== existing.nidNumber ||
    data.nidCardUrl !== existing.nidCardUrl ||
    (data.tradeLicenseNumber ?? null) !== existing.tradeLicenseNumber ||
    (data.tradeLicenseDocUrl ?? null) !== existing.tradeLicenseDocUrl;

  const profile = await prisma.sellerProfile.update({
    where: { userId },
    data: {
      ...data,
      bkashNumber:
        data.payoutMethod === SellerPayoutMethod.BKASH ? data.bkashNumber : null,
      bankName:
        data.payoutMethod === SellerPayoutMethod.BANK ? data.bankName : null,
      bankAccountName:
        data.payoutMethod === SellerPayoutMethod.BANK
          ? data.bankAccountName
          : null,
      bankAccountNumber:
        data.payoutMethod === SellerPayoutMethod.BANK
          ? data.bankAccountNumber
          : null,
      city: data.city ?? null,
      country: data.country ?? null,
      tradeLicenseNumber: data.tradeLicenseNumber ?? null,
      tradeLicenseDocUrl: data.tradeLicenseDocUrl ?? null,
      ...(documentChanged ||
      (existing.kycStatus === SellerKycStatus.VERIFIED &&
        kycStatusForDocuments(data) !== SellerKycStatus.PENDING)
        ? { kycStatus: kycStatusForDocuments(data), kycNote: null }
        : {}),
    },
  });
  return { profile };
};

// Pore trade license diye KYC submit/resubmit
const submitKyc = async (
  userId: string,
  payload: { tradeLicenseNumber?: string; tradeLicenseDocUrl?: string },
) => {
  const existing = await prisma.sellerProfile.findUnique({
    where: { userId },
    select: { id: true, shopName: true },
  });
  if (!existing) {
    throw new AppError(
      status.NOT_FOUND,
      "Create a seller account before submitting KYC",
    );
  }

  const tradeLicenseNumber = clean(payload?.tradeLicenseNumber);
  const tradeLicenseDocUrl = clean(payload?.tradeLicenseDocUrl);
  if (!tradeLicenseNumber) {
    throw new AppError(status.BAD_REQUEST, "Trade license number is required");
  }
  if (!tradeLicenseDocUrl) {
    throw new AppError(
      status.BAD_REQUEST,
      "Trade license document is required",
    );
  }

  const profile = await prisma.sellerProfile.update({
    where: { userId },
    data: {
      tradeLicenseNumber,
      tradeLicenseDocUrl,
      kycStatus: SellerKycStatus.PENDING,
      kycNote: null,
    },
  });

  await notifyAdmins({
    type: "KYC_SUBMITTED",
    title: "KYC submitted",
    message: `Seller "${existing.shopName}" submitted trade license for KYC review.`,
    link: "/sellers",
    // Resubmit-eo notun notification jabe bole time shoho key
    dedupeKey: `seller:${userId}:kyc:${Date.now()}`,
  });

  return { profile };
};

const toNumber = (value: Prisma.Decimal | null | undefined) =>
  value ? Number(value.toString()) : 0;

const round2 = (value: number) => Math.round(value * 100) / 100;

// availableBalance = AVAILABLE earning − (PENDING+APPROVED+PAID payout)
const getAvailableBalance = async (userId: string) => {
  const [available, payouts] = await Promise.all([
    prisma.sellerEarning.aggregate({
      where: { sellerId: userId, status: SellerEarningStatus.AVAILABLE },
      _sum: { sellerAmount: true },
    }),
    prisma.payoutRequest.aggregate({
      where: {
        sellerId: userId,
        status: {
          in: [
            PayoutRequestStatus.PENDING,
            PayoutRequestStatus.APPROVED,
            PayoutRequestStatus.PAID,
          ],
        },
      },
      _sum: { amount: true },
    }),
  ]);
  return Math.max(
    0,
    round2(toNumber(available._sum.sellerAmount) - toNumber(payouts._sum.amount)),
  );
};

const getDashboard = async (userId: string) => {
  const [
    profile,
    totalProducts,
    activeProducts,
    soldCount,
    earningByStatus,
    availableBalance,
    products,
    soldOrders,
    earnings,
    payoutRequests,
  ] = await Promise.all([
    prisma.sellerProfile.findUnique({ where: { userId } }),
    prisma.product.count({ where: { sellerId: userId, isDeleted: false } }),
    prisma.product.count({
      where: { sellerId: userId, isDeleted: false, status: ProductStatus.ACTIVE },
    }),
    prisma.orderItem.count({
      where: { sellerId: userId, order: { status: { not: OrderStatus.CANCELLED } } },
    }),
    prisma.sellerEarning.groupBy({
      by: ["status"],
      where: { sellerId: userId },
      _sum: { sellerAmount: true },
    }),
    getAvailableBalance(userId),
    prisma.product.findMany({
      where: { sellerId: userId, isDeleted: false },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.orderItem.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        order: {
          select: {
            id: true,
            status: true,
            currency: true,
            createdAt: true,
            updatedAt: true,
            paidAt: true,
            statusHistory: {
              select: { status: true, createdAt: true },
              orderBy: { createdAt: "asc" },
            },
            payments: { select: { status: true, refundedAt: true } },
          },
        },
      },
    }),
    prisma.sellerEarning.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.payoutRequest.findMany({
      where: { sellerId: userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const sumFor = (earningStatus: SellerEarningStatus) =>
    toNumber(
      earningByStatus.find((row) => row.status === earningStatus)?._sum
        .sellerAmount,
    );
  const pendingEarning = sumFor(SellerEarningStatus.PENDING);
  const availableEarning = sumFor(SellerEarningStatus.AVAILABLE);
  const totalEarning = round2(
    pendingEarning + availableEarning + sumFor(SellerEarningStatus.PAID),
  );

  return {
    profile,
    stats: {
      totalProducts,
      activeProducts,
      soldCount,
      totalEarning,
      pendingEarning: round2(pendingEarning),
      availableEarning: round2(availableEarning),
      availableBalance,
    },
    // Decimal gula number kore pathai, frontend-e hishab sohoj hobe
    products: products.map((product) => ({
      ...product,
      price: toNumber(product.price),
    })),
    soldOrders: soldOrders.map((item) => ({
      ...item,
      unitPrice: toNumber(item.unitPrice),
      totalPrice: toNumber(item.totalPrice),
    })),
    earnings: earnings.map((earning) => ({
      ...earning,
      grossAmount: toNumber(earning.grossAmount),
      commissionPercent: toNumber(earning.commissionPercent),
      commissionAmount: toNumber(earning.commissionAmount),
      sellerAmount: toNumber(earning.sellerAmount),
    })),
    payoutRequests: payoutRequests.map((request) => ({
      ...request,
      amount: toNumber(request.amount),
    })),
  };
};

const createPayoutRequest = async (userId: string, payload: { amount?: unknown }) => {
  const profile = await prisma.sellerProfile.findUnique({
    where: { userId },
  });
  if (!profile) {
    throw new AppError(
      status.BAD_REQUEST,
      "Create a seller account before requesting a payout",
    );
  }
  if (profile.status !== SellerStatus.ACTIVE) {
    throw new AppError(
      status.BAD_REQUEST,
      "Your seller account is suspended. Payout requests are not allowed.",
    );
  }

  const amount = round2(Number(payload?.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError(status.BAD_REQUEST, "Payout amount must be greater than 0");
  }

  const availableBalance = await getAvailableBalance(userId);
  if (amount > availableBalance) {
    throw new AppError(
      status.BAD_REQUEST,
      `Payout amount exceeds your available balance of ${availableBalance}`,
    );
  }

  // Method snapshot: pore profile change holeo ei request-er
  // payout kothay jabe seta ekhanei lekha thakbe
  const method =
    profile.payoutMethod === SellerPayoutMethod.BKASH
      ? `BKASH:${profile.bkashNumber}`
      : `BANK:${profile.bankName} - ${profile.bankAccountName} - ${profile.bankAccountNumber}`;

  const request = await prisma.payoutRequest.create({
    data: { sellerId: userId, amount, method },
  });

  await notifyUsers([
    {
      userId,
      type: "PAYOUT_REQUESTED",
      title: "Payout requested",
      message: `Your payout request of ${amount} BDT has been submitted.`,
      link: "/dashboard/seller",
      dedupeKey: `payout:${request.id}:requested:seller`,
    },
  ]);
  await notifyAdmins({
    type: "PAYOUT_REQUESTED",
    title: "New payout request",
    message: `Seller "${profile.shopName}" requested a payout of ${amount} BDT.`,
    link: "/sellers",
    dedupeKey: `payout:${request.id}:requested`,
  });

  return {
    payoutRequest: { ...request, amount: toNumber(request.amount) },
    availableBalance: round2(availableBalance - amount),
  };
};

// Admin list: ekhane document field (NID/trade license) thakbe,
// karon admin-ke KYC review korte hobe. Public API-te egula jay na.
const getAdminList = async () => {
  const [profiles, earningTotals, pendingPayouts, payoutRequests] = await Promise.all([
    prisma.sellerProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            _count: {
              select: { products: { where: { isDeleted: false } } },
            },
          },
        },
      },
    }),
    prisma.sellerEarning.groupBy({
      by: ["sellerId"],
      where: { status: { not: SellerEarningStatus.CANCELLED } },
      _sum: { sellerAmount: true },
    }),
    prisma.payoutRequest.groupBy({
      by: ["sellerId"],
      where: { status: PayoutRequestStatus.PENDING },
      _count: { _all: true },
    }),
    // Admin payout approve/reject/paid button-er jonno request list-o jabe
    prisma.payoutRequest.findMany({
      where: {
        status: {
          in: [PayoutRequestStatus.PENDING, PayoutRequestStatus.APPROVED],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const earningMap = new Map(
    earningTotals.map((row) => [row.sellerId, toNumber(row._sum.sellerAmount)]),
  );
  const pendingMap = new Map(
    pendingPayouts.map((row) => [row.sellerId, row._count._all]),
  );

  // Payout request seller onujayi agei Map-e sajai: age prottek
  // seller-er jonno puro list filter hoto O(sellers x payouts).
  const payoutsBySeller = new Map<string, typeof payoutRequests>();
  for (const request of payoutRequests) {
    const list = payoutsBySeller.get(request.sellerId) ?? [];
    list.push(request);
    payoutsBySeller.set(request.sellerId, list);
  }

  const sellers = profiles.map((profile) => {
    const { user, ...rest } = profile;
    const { _count, ...userInfo } = user;
    return {
      ...rest,
      user: userInfo,
      productCount: _count.products,
      totalEarning: round2(earningMap.get(profile.userId) ?? 0),
      pendingPayouts: pendingMap.get(profile.userId) ?? 0,
      payoutRequests: (payoutsBySeller.get(profile.userId) ?? []).map(
        (request) => ({ ...request, amount: toNumber(request.amount) }),
      ),
    };
  });

  return { sellers };
};

// Admin route-er :id profile id-o hote pare, userId-o — dutai cholbe
const findProfileByIdOrUserId = async (id: string) => {
  const profile = await prisma.sellerProfile.findFirst({
    where: { OR: [{ id }, { userId: id }] },
  });
  if (!profile) {
    throw new AppError(status.NOT_FOUND, "Seller account not found");
  }
  return profile;
};

const updateSellerStatus = async (id: string, payload: { status?: string }) => {
  const nextStatus = clean(payload?.status) as SellerStatus | undefined;
  if (nextStatus !== SellerStatus.ACTIVE && nextStatus !== SellerStatus.SUSPENDED) {
    throw new AppError(status.BAD_REQUEST, "Status must be ACTIVE or SUSPENDED");
  }

  const existing = await findProfileByIdOrUserId(id);
  const profile = await prisma.sellerProfile.update({
    where: { id: existing.id },
    data: { status: nextStatus },
  });

  await notifyUsers([
    {
      userId: profile.userId,
      type: "SELLER_STATUS",
      title:
        nextStatus === SellerStatus.SUSPENDED
          ? "Seller account suspended"
          : "Seller account reactivated",
      message:
        nextStatus === SellerStatus.SUSPENDED
          ? "Your seller account has been suspended. Contact support for details."
          : "Your seller account is active again. You can post products now.",
      link: "/dashboard/seller",
      dedupeKey: `seller:${profile.userId}:status:${nextStatus}:${Date.now()}`,
    },
  ]);

  return { profile };
};

const updateSellerKyc = async (
  id: string,
  payload: { status?: string; note?: string },
) => {
  const nextStatus = clean(payload?.status) as SellerKycStatus | undefined;
  if (
    nextStatus !== SellerKycStatus.VERIFIED &&
    nextStatus !== SellerKycStatus.REJECTED
  ) {
    throw new AppError(status.BAD_REQUEST, "KYC status must be VERIFIED or REJECTED");
  }

  const existing = await findProfileByIdOrUserId(id);
  // Verified Seller mane NID + trade license dutai verify kora —
  // trade license chara admin-o VERIFIED korte parbe na.
  if (
    nextStatus === SellerKycStatus.VERIFIED &&
    (!existing.nidNumber ||
      !existing.nidCardUrl ||
      !existing.tradeLicenseNumber ||
      !existing.tradeLicenseDocUrl)
  ) {
    throw new AppError(
      status.BAD_REQUEST,
      "Trade license number and document are required before a seller can be verified",
    );
  }
  const profile = await prisma.sellerProfile.update({
    where: { id: existing.id },
    data: {
      kycStatus: nextStatus,
      kycNote: clean(payload?.note) ?? null,
    },
  });

  await notifyUsers([
    {
      userId: profile.userId,
      type: "SELLER_KYC",
      title:
        nextStatus === SellerKycStatus.VERIFIED
          ? "KYC verified"
          : "KYC rejected",
      message:
        nextStatus === SellerKycStatus.VERIFIED
          ? "Your NID and trade license have been verified. You are now a Verified Seller."
          : `Your seller KYC was rejected.${profile.kycNote ? ` Reason: ${profile.kycNote}` : " Please resubmit your documents."}`,
      link: "/dashboard/seller",
      dedupeKey: `seller:${profile.userId}:kyc:${nextStatus}:${Date.now()}`,
    },
  ]);

  return { profile };
};

const updatePayoutRequest = async (
  id: string,
  payload: { status?: string; note?: string },
) => {
  const nextStatus = clean(payload?.status) as PayoutRequestStatus | undefined;
  if (
    nextStatus !== PayoutRequestStatus.APPROVED &&
    nextStatus !== PayoutRequestStatus.REJECTED &&
    nextStatus !== PayoutRequestStatus.PAID
  ) {
    throw new AppError(
      status.BAD_REQUEST,
      "Payout status must be APPROVED, REJECTED or PAID",
    );
  }

  const existing = await prisma.payoutRequest.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(status.NOT_FOUND, "Payout request not found");
  }

  const request = await prisma.payoutRequest.update({
    where: { id },
    data: {
      status: nextStatus,
      ...(payload?.note !== undefined
        ? { note: clean(payload.note) ?? null }
        : {}),
    },
  });

  const amount = toNumber(request.amount);
  const titleByStatus = {
    [PayoutRequestStatus.APPROVED]: "Payout approved",
    [PayoutRequestStatus.PAID]: "Payout paid",
    [PayoutRequestStatus.REJECTED]: "Payout rejected",
  } as const;
  const messageByStatus = {
    [PayoutRequestStatus.APPROVED]: `Your payout request of ${amount} BDT has been approved.`,
    [PayoutRequestStatus.PAID]: `Your payout of ${amount} BDT has been paid.`,
    [PayoutRequestStatus.REJECTED]: `Your payout request of ${amount} BDT was rejected.${request.note ? ` Reason: ${request.note}` : ""}`,
  } as const;

  await notifyUsers([
    {
      userId: request.sellerId,
      type: "PAYOUT_STATUS",
      title: titleByStatus[nextStatus],
      message: messageByStatus[nextStatus],
      link: "/dashboard/seller",
      dedupeKey: `payout:${request.id}:status:${nextStatus}:${Date.now()}`,
    },
  ]);

  return { payoutRequest: { ...request, amount } };
};

export const sellerService = {
  getMyProfile,
  createSellerProfile,
  updateMyProfile,
  submitKyc,
  getDashboard,
  createPayoutRequest,
  getAdminList,
  updateSellerStatus,
  updateSellerKyc,
  updatePayoutRequest,
};
