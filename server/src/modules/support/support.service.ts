import status from "http-status";
import { ProductStatus } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { AppError } from "../../shared/errors/appError";

// Support chatbot: rule-based smart reply (Bangla + English).
// Bhabishyote AI connect: Vercel ENV-te AI_CHAT_API_KEY (+ chaile
// AI_CHAT_API_URL / AI_CHAT_MODEL) bosalei ei route AI diye reply
// dibe; key na thakle rule-based cholbe. Key chat-e kokhono na.
const AI_KEY = process.env.AI_CHAT_API_KEY;
const AI_URL =
  process.env.AI_CHAT_API_URL || "https://api.openai.com/v1/chat/completions";
const AI_MODEL = process.env.AI_CHAT_MODEL || "gpt-4o-mini";

// ---- Spam / scam filter ----
const SCAM_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /https?:\/\/|www\./i, reason: "external link" },
  { pattern: /\b[a-z0-9-]+\.(com|net|org|xyz|top|click|site|online|info|biz|io|me|link)\b/i, reason: "external link" },
  { pattern: /(bkash|nagad|rocket)\s*(number|no|num|account).{0,20}(dao|din|send|pathao|give|share)/i, reason: "payment number request" },
  { pattern: /(send|pathao|transfer).{0,25}(money|taka|tk|bkash|nagad)/i, reason: "money request" },
  { pattern: /(otp|password|pin)\s*(dao|din|send|share|code)/i, reason: "credential request" },
  { pattern: /(telegram|whatsapp|imo)\s*(number|link|group|channel|e aso|join)/i, reason: "off-platform contact" },
  { pattern: /(free|win|won|prize|lottery|gift).{0,20}(money|taka|iphone|prize|gift card)/i, reason: "prize scam" },
  { pattern: /(crypto|bitcoin|usdt|investment).{0,25}(double|profit|earn|income|return)/i, reason: "investment scam" },
  { pattern: /\b01[3-9]\d{8}\b/, reason: "phone number" },
];

const detectScam = (message: string) => {
  for (const { pattern, reason } of SCAM_PATTERNS) {
    if (pattern.test(message)) return reason;
  }
  return null;
};

const blockVisitor = async (visitorId: string, reason: string, minutes: number) => {
  const blockedUntil = new Date(Date.now() + minutes * 60_000);
  await prisma.supportBlock.upsert({
    where: { visitorId },
    create: { visitorId, reason, blockedUntil },
    update: {
      reason,
      blockedUntil,
      offenseCount: { increment: 1 },
    },
  });
  return blockedUntil;
};

// ---- Rule-based answer (Bangla + English keyword) ----
type Rule = { keys: string[]; answer: string };
const RULES: Rule[] = [
  {
    keys: ["hello", "hi", "hey", "salam", "assalamu", "হ্যালো", "হাই", "আসসালামু"],
    answer:
      "Hello! Welcome to Opperd. Ask me about products, orders, payment, delivery, selling or your account — বাংলায়ও জিজ্ঞেস করতে পারেন।",
  },
  {
    keys: ["order track", "tracking", "order status", "amar order", "order koi", "অর্ডার", "ট্র্যাক"],
    answer:
      "To track your order: login, then open Orders from the menu (or visit opperd.com/orders). Each order shows its live status — Placed → Paid → Processing → Shipped → Out for delivery → Delivered. অর্ডার পেজেই প্রতিটা ধাপ দেখতে পাবেন।",
  },
  {
    keys: ["payment", "pay", "bkash", "stripe", "card", "পেমেন্ট", "বিকাশ", "টাকা দিব", "taka dibo"],
    answer:
      "Opperd accepts bKash and Stripe (Visa/Mastercard/Amex). At checkout both options are always available, and you pay the converted amount in your own currency. কখনোই chat-এ কারো personal bKash number-এ টাকা পাঠাবেন না — শুধু website checkout দিয়ে payment করুন।",
  },
  {
    keys: ["refund", "taka ferot", "money back", "রিফান্ড", "টাকা ফেরত"],
    answer:
      "Refunds go back to your original payment method (bKash or card) after admin approval. If your order has a problem, tell me your order ID here or contact support — admin will check and process it. Refund পেতে order ID-টা এখানে লিখুন।",
  },
  {
    keys: ["delivery", "shipping", "courier", "koto din", "ডেলিভারি", "কত দিন"],
    answer:
      "Delivery time depends on the seller and your location — each product page shows the estimated delivery days. After payment, the seller ships and you can follow every step on the order tracking page.",
  },
  {
    keys: ["sell", "seller", "shop khul", "product post", "বিক্রি", "সেলার", "দোকান"],
    answer:
      "Selling on Opperd is free: create an account, choose the Seller tab (NID required), then post your product from the Sell page. Add a trade license later to become a Verified Seller. Seller account খুলতে Join পেজে Seller tab বেছে নিন।",
  },
  {
    keys: ["login", "otp", "password", "account khul", "sign up", "লগইন", "পাসওয়ার্ড", "অ্যাকাউন্ট"],
    answer:
      "Login problem? 1) Check the email spelling. 2) OTP না এলে spam folder দেখুন, তারপর Resend চাপুন। 3) Password ভুলে গেলে 'Forgot password' ব্যবহার করুন। Google দিয়েও sign in করা যায়। Still stuck? Write the exact error here and admin will help.",
  },
  {
    keys: ["stock", "available", "ache ki", "pawa jabe", "স্টক", "আছে কি"],
    answer:
      "Every product card shows its stock: 'N in stock' means available, 'Stock out' means it cannot be bought right now. Product-এর নাম লিখলে আমি খুঁজে stock জানিয়ে দিচ্ছি।",
  },
  {
    keys: ["price", "dam", "koto taka", "দাম", "কত টাকা"],
    answer:
      "Prices are shown on each product card in your selected currency. Product-এর নামটা লিখুন, আমি দামসহ খুঁজে দিচ্ছি।",
  },
  {
    keys: ["commission", "কমিশন"],
    answer:
      "Opperd keeps a small commission from each sale; the seller receives the rest after the order completes. Exact rate admin settings থেকে ঠিক করা হয়।",
  },
  {
    keys: ["contact", "support", "help", "যোগাযোগ", "সাহায্য"],
    answer:
      "You are already talking to Opperd support here. Write your problem in detail — if I cannot solve it, it goes straight to our admin team and their reply will appear in this chat.",
  },
  {
    keys: ["scam", "fraud", "প্রতারণা", "ভুয়া"],
    answer:
      "Stay safe: only pay through Opperd checkout (bKash/Stripe). Never send money to a personal number, never share OTP/password. কেউ এমন চাইলে এখানে জানান, আমরা block করে দেব।",
  },
];

const normalize = (text: string) => text.toLowerCase().trim();

const ruleAnswer = (message: string): string | null => {
  const text = normalize(message);
  for (const rule of RULES) {
    if (rule.keys.some((key) => text.includes(key))) return rule.answer;
  }
  return null;
};

// Product search: message-er word diye real product khuje stock shoho.
const productSearchAnswer = async (message: string): Promise<string | null> => {
  const words = normalize(message)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .slice(0, 5);
  if (words.length === 0) return null;
  const products = await prisma.product.findMany({
    where: {
      isDeleted: false,
      status: { in: [ProductStatus.ACTIVE, ProductStatus.OUT_OF_STOCK] },
      OR: words.map((word) => ({
        productTitle: { contains: word, mode: "insensitive" as const },
      })),
    },
    select: { id: true, productTitle: true, price: true, currency: true, quantity: true, status: true },
    take: 5,
    orderBy: { createdAt: "desc" },
  });
  if (products.length === 0) return null;
  const lines = products.map((p) => {
    const stock =
      p.status === ProductStatus.OUT_OF_STOCK || p.quantity <= 0
        ? "Stock out"
        : `${p.quantity} in stock`;
    return `• ${p.productTitle} — ${p.currency} ${Number(p.price)} (${stock}) — opperd.com/products/${p.id}`;
  });
  return `I found these on Opperd:\n${lines.join("\n")}`;
};

// AI route (ENV-te key thaklei cholbe, na hole null -> rule-based)
const aiAnswer = async (message: string): Promise<string | null> => {
  if (!AI_KEY) return null;
  try {
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${AI_KEY}`,
      },
      body: JSON.stringify({
        model: AI_MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are Opperd support assistant for opperd.com, a Bangladeshi marketplace (second-hand and new products). Payment: bKash and Stripe only, buyer pays converted amount in own currency. Never ask for OTP, password, or personal payment numbers. Answer briefly in the customer's language (Bangla or English).",
          },
          { role: "user", content: message },
        ],
        max_tokens: 400,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
};

const getConversation = async (visitorId: string, userId?: string) => {
  const existing = await prisma.supportConversation.findUnique({
    where: { visitorId },
  });
  if (existing) {
    if (userId && !existing.userId) {
      return prisma.supportConversation.update({
        where: { id: existing.id },
        data: { userId },
      });
    }
    return existing;
  }
  return prisma.supportConversation.create({
    data: { visitorId, userId: userId ?? null },
  });
};

const sendMessage = async (
  visitorId: string,
  message: string,
  userId?: string,
) => {
  const body = message.trim().slice(0, 1000);
  if (!visitorId || visitorId.length < 8 || visitorId.length > 64) {
    throw new AppError(status.BAD_REQUEST, "Invalid visitor id");
  }
  if (!body) throw new AppError(status.BAD_REQUEST, "Message is empty");

  const block = await prisma.supportBlock.findUnique({ where: { visitorId } });
  if (block && block.blockedUntil > new Date()) {
    throw new AppError(
      status.TOO_MANY_REQUESTS,
      `Chat temporarily blocked until ${block.blockedUntil.toISOString()} due to spam/scam activity.`,
    );
  }

  const conversation = await getConversation(visitorId, userId);
  const scamReason = detectScam(body);

  // Ek-i message bar bar = spam
  const tenMinutesAgo = new Date(Date.now() - 10 * 60_000);
  const repeats = await prisma.supportMessage.count({
    where: {
      conversationId: conversation.id,
      sender: "CUSTOMER",
      body,
      createdAt: { gte: tenMinutesAgo },
    },
  });

  await prisma.supportMessage.create({
    data: {
      conversationId: conversation.id,
      sender: "CUSTOMER",
      body,
      flagged: Boolean(scamReason),
    },
  });

  let reply: string;
  let needsAdmin = false;

  if (scamReason) {
    const oneHourAgo = new Date(Date.now() - 60 * 60_000);
    const offenses = await prisma.supportMessage.count({
      where: {
        conversationId: conversation.id,
        sender: "CUSTOMER",
        flagged: true,
        createdAt: { gte: oneHourAgo },
      },
    });
    if (offenses >= 3) {
      await blockVisitor(visitorId, scamReason, 60);
      reply =
        "Your chat has been temporarily blocked for 1 hour due to repeated spam/scam patterns. Opperd support never asks for OTP, password or personal payment numbers.";
    } else {
      reply =
        "That message looks like spam/scam content (link, phone or payment number), so it was blocked. Please write your real question about Opperd — product, order, payment or account. বারবার এমন পাঠালে chat temporary block হয়ে যাবে।";
    }
  } else if (repeats >= 3) {
    await blockVisitor(visitorId, "repeated message", 30);
    reply =
      "You sent the same message many times, so chat is paused for 30 minutes. Your question is already with us — admin reply will appear here.";
    needsAdmin = true;
  } else {
    reply =
      (await aiAnswer(body)) ??
      ruleAnswer(body) ??
      (await productSearchAnswer(body)) ??
      "";
    if (!reply) {
      needsAdmin = true;
      reply =
        "Thanks! I could not answer that myself, so I sent it to the Opperd admin team. Their reply will appear right here in this chat. আপনার প্রশ্নটা admin-এর কাছে পাঠানো হয়েছে।";
    }
  }

  const botMessage = await prisma.supportMessage.create({
    data: { conversationId: conversation.id, sender: "BOT", body: reply },
  });
  await prisma.supportConversation.update({
    where: { id: conversation.id },
    data: {
      status: needsAdmin ? "OPEN" : "ANSWERED",
      lastMessageAt: new Date(),
    },
  });

  return { reply: botMessage, needsAdmin };
};

const getMessages = async (visitorId: string) => {
  const conversation = await prisma.supportConversation.findUnique({
    where: { visitorId },
    include: {
      messages: { orderBy: { createdAt: "asc" }, take: 100 },
    },
  });
  return conversation?.messages ?? [];
};

// ---- Admin inbox ----
const adminListConversations = async () => {
  return prisma.supportConversation.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 50,
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
};

const adminReply = async (conversationId: string, body: string) => {
  const text = body.trim().slice(0, 2000);
  if (!text) throw new AppError(status.BAD_REQUEST, "Reply is empty");
  const conversation = await prisma.supportConversation.findUnique({
    where: { id: conversationId },
  });
  if (!conversation) throw new AppError(status.NOT_FOUND, "Conversation not found");
  const message = await prisma.supportMessage.create({
    data: { conversationId, sender: "ADMIN", body: text },
  });
  await prisma.supportConversation.update({
    where: { id: conversationId },
    data: { status: "ANSWERED", lastMessageAt: new Date() },
  });
  return message;
};

const adminClose = async (conversationId: string) => {
  return prisma.supportConversation.update({
    where: { id: conversationId },
    data: { status: "CLOSED" },
  });
};

const adminListBlocks = async () => {
  return prisma.supportBlock.findMany({
    orderBy: { blockedUntil: "desc" },
    take: 50,
  });
};

const adminUnblock = async (id: string) => {
  return prisma.supportBlock.delete({ where: { id } });
};

export const supportService = {
  sendMessage,
  getMessages,
  adminListConversations,
  adminReply,
  adminClose,
  adminListBlocks,
  adminUnblock,
};
