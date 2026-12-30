import status from "http-status";
import { ProductStatus } from "@prisma/client";
import { prisma } from "../../database/prisma";
import { AppError } from "../../shared/errors/appError";

// Support chatbot: boro knowledge base + fuzzy matching (Bangla, Banglish,
// English). Bhabishyote AI connect: Vercel ENV-te AI_CHAT_API_KEY (+ chaile
// AI_CHAT_API_URL / AI_CHAT_MODEL) bosalei ei route AI diye reply dibe;
// key na thakle knowledge base cholbe. Key chat-e kokhono na.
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

// ---- Text normalize + fuzzy matching ----
// Bangla script, Banglish ar English — tin bhabei proshno bujhbe.
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const wordsOf = (text: string) => normalize(text).split(" ").filter(Boolean);

// Chhoto spelling bhul dhora: ekta letter edik-odik holeo match.
const editDistance1 = (a: string, b: string): boolean => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

const wordMatches = (word: string, keyWord: string): boolean => {
  if (word === keyWord) return true;
  // Bangla script-e partial match (prottay jog holeo dhore)
  if (/[ঀ-৿]/.test(keyWord)) {
    if (word.length < 3 || keyWord.length < 3) return false;
    return word.includes(keyWord) || keyWord.includes(word);
  }
  if (keyWord.length >= 4 && word.startsWith(keyWord)) return true;
  if (word.length >= 4 && keyWord.startsWith(word)) return true;
  if (word.length >= 4 && keyWord.length >= 4) return editDistance1(word, keyWord);
  return false;
};

type Lang = "bn" | "banglish" | "en";
type Rule = {
  keys: string[];
  answer: Record<Lang, string>;
  needsAdmin?: boolean;
};

// Proshno je bhashay, uttor sei bhashay: Bangla script -> bn,
// Banglish word beshi -> banglish, na hole English.
const BANGLISH_WORDS = new Set([
  "ki","kivabe","ache","korbo","chai","lagbe","hobe","dao","amar","apnar",
  "koto","taka","bhule","parbo","jabe","naki","kothay","keno","kokhon",
  "pabo","dibo","korle","hole","na","nai","hoy","hocche","parchi","chaiye",
  "bolen","bolun","janen","mane","somossa","bhalo","ekta","kono","sahajjo",
  "dhonnobad","bikri","kinbo","bechte","khulbo","ashe","geche","dorkar","korun","korte","pathao","bolun","diben","paben","lagbe","chaile",
]);
const ENGLISH_WORDS = new Set([
  "how","what","where","when","why","can","could","please","the","is","are",
  "do","does","my","your","i","you","want","need","buy","sell","order",
  "payment","delivery","account","help","thank","thanks","hello","hi",
]);

const detectLang = (message: string): Lang => {
  if (/[\u0980-\u09FF]/.test(message)) return "bn";
  const words = wordsOf(message);
  let banglish = 0;
  let english = 0;
  for (const w of words) {
    if (BANGLISH_WORDS.has(w)) banglish++;
    if (ENGLISH_WORDS.has(w)) english++;
  }
  return banglish > english ? "banglish" : "en";
};

// Score: puro phrase mile gele beshi, alada word mile gele kom.
// Sobcheye beshi score-er rule jite, tai ek-i proshno onno bhabe
// korleo sothik uttor ashe.
const scoreRule = (text: string, words: string[], rule: Rule): number => {
  let score = 0;
  for (const rawKey of rule.keys) {
    const key = normalize(rawKey);
    if (!key) continue;
    if (key.includes(" ")) {
      if (text.includes(key)) score += 10 + key.length / 4;
      else {
        const keyWords = [...new Set(key.split(" "))];
        const hit = keyWords.filter((kw) =>
          words.some((w) => wordMatches(w, kw)),
        ).length;
        if (hit === keyWords.length) score += 7;
        else if (hit >= 2) score += hit * 1.5;
      }
    } else if (words.some((w) => wordMatches(w, key))) {
      score += key.length >= 5 ? 4 : 3;
    }
  }
  return score;
};


// ---- Knowledge base: Opperd-er sob feature, tin bhashay uttor ----
const RULES: Rule[] = [
  {
    keys: ["opperd ki", "what is opperd", "opperd mane ki", "ei website ki", "website ta ki", "অপার্ড কী", "ওয়েবসাইটটা কী", "about opperd", "opperd somporke"],
    answer: {
      bn: "Opperd হলো বাংলাদেশের online marketplace (opperd.com), যেখানে নতুন (first-hand) আর second-hand দুই ধরনের product-ই কেনা-বেচা যায় — electronics, furniture, fashion, vehicles সহ অনেক কিছু। যে কেউ account খুলে কিনতে ও বেচতে পারে।",
      banglish: "Opperd holo Bangladesh-er online marketplace (opperd.com), jekhane notun (first-hand) ar second-hand dui dhoroner product-i kena-becha jay — electronics, furniture, fashion, vehicles shoho onek kichu. Je keu account khule kinte o bechte pare.",
      en: "Opperd is a Bangladeshi online marketplace (opperd.com) where you can buy and sell both new (first-hand) and second-hand products — electronics, furniture, fashion, vehicles and more. Anyone can open an account to buy or sell.",
    },
  },
  {
    keys: ["kothay", "location kothay", "office kothay", "address ki", "where are you", "কোথায়", "ঠিকানা", "অফিস কোথায়", "kon desh", "bangladesh er ki"],
    answer: {
      bn: "Opperd বাংলাদেশভিত্তিক online marketplace — সবকিছু opperd.com-এই হয়, দোকানে যাওয়ার দরকার নেই। কেনা-বেচা, payment, delivery সব online-এ। Navbar থেকে location set করলে কাছের product আগে দেখাবে।",
      banglish: "Opperd Bangladesh-based online marketplace — shobkichu opperd.com-ei hoy, dokane jawar dorkar nai. Kena-becha, payment, delivery shob online-e. Navbar theke location set korle kacher product age dekhabe.",
      en: "Opperd is an online marketplace based in Bangladesh — everything happens on opperd.com, no shop visit needed. Buying, selling, payment and delivery are all online. Set your location in the navbar to see nearby products first.",
    },
  },
  {
    keys: ["kara chalay", "owner ke", "malik ke", "who runs", "founder", "মালিক কে", "কারা চালায়"],
    answer: {
      bn: "Opperd চালায় বাংলাদেশের Opperd team। কোনো দরকার হলে এই chat-এই লিখুন — উত্তর না পেলে message সরাসরি admin team-এর কাছে যাবে, তাদের reply এই chat-এই আসবে।",
      banglish: "Opperd chalay Bangladesh-er Opperd team. Kono dorkar hole ei chat-ei likhun — uttor na pele message shorashori admin team-er kache jabe, tader reply ei chat-ei ashbe.",
      en: "Opperd is run by the Opperd team in Bangladesh. Write here for anything you need — if I cannot answer, your message goes straight to the admin team and their reply appears in this chat.",
    },
  },
  {
    keys: ["contact", "jogajog", "phone number dao", "email dao", "helpline", "যোগাযোগ", "হেল্পলাইন", "support number"],
    answer: {
      bn: "আপনি ইতিমধ্যে Opperd support-এর সাথেই কথা বলছেন — এই chat-ই সবচেয়ে দ্রুত উপায়। সমস্যাটা বিস্তারিত লিখুন; উত্তর দিতে না পারলে admin team-এর inbox-এ যাবে, reply এই chat-এই পাবেন।",
      banglish: "Apni already Opperd support-er sathei kotha bolchen — ei chat-i shobcheye druto upay. Somossata bistarito likhun; uttor dite na parle admin team-er inbox-e jabe, reply ei chat-ei paben.",
      en: "You are already talking to Opperd support — this chat is the fastest way. Describe your problem in detail; if I cannot answer, it goes to the admin team inbox and their reply appears right here.",
    },
  },
  {
    keys: ["admin", "manush er sathe", "human", "real person", "admin ke dao", "অ্যাডমিন", "মানুষের সাথে"],
    answer: {
      bn: "ঠিক আছে, আপনার message admin team-এর কাছে পাঠানো হয়েছে। তাদের reply এই chat-এই আসবে, একটু অপেক্ষা করুন। এর মধ্যে product/order/payment নিয়ে প্রশ্ন থাকলে আমাকেও জিজ্ঞেস করতে পারেন।",
      banglish: "Thik ache, apnar message admin team-er kache pathano hoyeche. Tader reply ei chat-ei ashbe, ektu opekkha korun. Er moddhe product/order/payment niye proshno thakle amakeo jiggesh korte paren.",
      en: "Done — your message has been sent to the admin team. Their reply will appear in this chat, please wait a little. Meanwhile you can also ask me about products, orders or payment.",
    },
    needsAdmin: true,
  },
  {
    keys: ["kivabe kinbo", "how to buy", "buy korbo", "order korbo kivabe", "কীভাবে কিনব", "কিনতে চাই", "অর্ডার করব"],
    answer: {
      bn: "কেনা সহজ: ১) পছন্দের product-এ Buy Now চাপুন (বা Add to Cart করে checkout)। ২) Account না থাকলে sign up/login করুন। ৩) Checkout-এ bKash বা Stripe দিয়ে payment করুন। Payment হলেই order confirm, Orders page-এ tracking দেখতে পাবেন।",
      banglish: "Kena shohoj: 1) Pochonder product-e Buy Now chapun (ba Add to Cart kore checkout). 2) Account na thakle sign up/login korun. 3) Checkout-e bKash ba Stripe diye payment korun. Payment holei order confirm, Orders page-e tracking dekhte paben.",
      en: "Buying is easy: 1) Tap Buy Now on the product (or Add to Cart, then checkout). 2) Sign up or login if you have no account. 3) Pay at checkout with bKash or Stripe. Once paid, the order is confirmed and you can track it on the Orders page.",
    },
  },
  {
    keys: ["account chara", "guest", "login chara kinte", "without account", "অ্যাকাউন্ট ছাড়া"],
    answer: {
      bn: "Product দেখতে account লাগে না, কিন্তু কিনতে বা বেচতে account লাগবে। Sign up ফ্রি — Join page থেকে Customer বা Seller account খুলতে পারবেন, Google দিয়েও sign in করা যায়।",
      banglish: "Product dekhte account lage na, kintu kinte ba bechte account lagbe. Sign up free — Join page theke Customer ba Seller account khulte parben, Google diyeo sign in kora jay.",
      en: "You can browse products without an account, but buying or selling needs one. Sign-up is free — open a Customer or Seller account from the Join page, or sign in with Google.",
    },
  },
  {
    keys: ["sell", "seller account", "shop khulbo", "product post", "bikri korbo", "bechte chai", "বিক্রি", "সেলার", "দোকান খুলব", "পণ্য বেচব"],
    answer: {
      bn: "বেচা ফ্রি: Join page-এ Seller tab বেছে Seller Account খুলুন (NID লাগবে), তারপর Sell page থেকে ছবি, দাম আর quantity দিয়ে product post করুন। Product homepage, All Products আর category সব জায়গায় দেখাবে। Trade license যোগ করলে Verified Seller badge পাবেন।",
      banglish: "Becha free: Join page-e Seller tab beche Seller Account khulun (NID lagbe), tarpor Sell page theke chobi, dam ar quantity diye product post korun. Product homepage, All Products ar category shob jaygay dekhabe. Trade license jog korle Verified Seller badge paben.",
      en: "Selling is free: choose the Seller tab on the Join page to open a Seller Account (NID required), then post your product from the Sell page with photos, price and quantity. It appears on the homepage, All Products and its category. Add a trade license to get the Verified Seller badge.",
    },
  },
  {
    keys: ["verified seller", "verify hobo", "badge", "ভেরিফাইড", "ব্যাজ"],
    answer: {
      bn: "Verified Seller হতে trade license লাগবে। Account খোলার সময়ই upload করতে পারেন, অথবা পরে seller settings/dashboard থেকে যোগ করতে পারেন। শুধু NID দিলে account হবে, badge আসবে trade license যাচাইয়ের পর।",
      banglish: "Verified Seller hote trade license lagbe. Account kholar shomoy-i upload korte paren, othoba pore seller settings/dashboard theke jog korte paren. Shudhu NID dile account hobe, badge ashbe trade license jachai-er por.",
      en: "Verified Seller status needs a trade license. Upload it at sign-up or add it later from seller settings/dashboard. NID alone creates the account; the badge comes after trade license verification.",
    },
  },
  {
    keys: ["nid", "trade license", "document lagbe", "kagoj", "এনআইডি", "ট্রেড লাইসেন্স", "ডকুমেন্ট"],
    answer: {
      bn: "Seller account খুলতে NID number আর NID card-এর ছবি লাগবে। Verified Seller হতে trade license number ও document লাগবে (পরে যোগ করা যায়)। এই document public না — শুধু আপনি আর admin দেখতে পারে।",
      banglish: "Seller account khulte NID number ar NID card-er chobi lagbe. Verified Seller hote trade license number o document lagbe (pore jog kora jay). Ei document public na — shudhu apni ar admin dekhte pare.",
      en: "Opening a Seller Account needs your NID number and a photo of the NID card. Verified Seller also needs a trade license number and document (can be added later). These documents are never public — only you and admin can see them.",
    },
  },
  {
    keys: ["commission", "komission", "fee koto", "charge koto seller", "কমিশন"],
    answer: {
      bn: "Opperd প্রতিটা sale থেকে ছোট একটা commission রাখে, বাকি টাকা seller পায়। Exact হিসাব seller dashboard-এর Sales & Earnings-এ প্রতিটা order ধরে দেখা যায় — gross, commission আর আপনার amount আলাদা করে।",
      banglish: "Opperd protita sale theke chhoto ekta commission rakhe, baki taka seller pay. Exact hisab seller dashboard-er Sales & Earnings-e protita order dhore dekha jay — gross, commission ar apnar amount alada kore.",
      en: "Opperd keeps a small commission from each sale and the seller receives the rest. The exact split is shown per order in Sales & Earnings on the seller dashboard — gross, commission and your amount separately.",
    },
  },
  {
    keys: ["payout", "taka pabo kobe", "seller taka", "earning", "withdraw", "টাকা পাব কবে", "পেআউট", "আয়"],
    answer: {
      bn: "Order complete হলে earning 'Available' হবে। তারপর seller dashboard থেকে payout request করলে admin approve করে আপনার bKash/bank-এ পাঠিয়ে দেবে। Sales & Earnings page-এ সব হিসাব দেখতে পাবেন।",
      banglish: "Order complete hole earning 'Available' hobe. Tarpor seller dashboard theke payout request korle admin approve kore apnar bKash/bank-e pathiye dibe. Sales & Earnings page-e shob hisab dekhte paben.",
      en: "Once an order is completed, your earning becomes 'Available'. Request a payout from the seller dashboard and admin will approve and send it to your bKash or bank. All figures are in Sales & Earnings.",
    },
  },
  {
    keys: ["payment", "pay korbo", "bkash", "stripe", "card diye", "পেমেন্ট", "বিকাশ", "টাকা দিব", "taka dibo kivabe"],
    answer: {
      bn: "Payment দুইভাবে: bKash আর Stripe (Visa/Mastercard/Amex)। Checkout-এ দুটো option-ই সবসময় খোলা থাকে — যেটা আছে সেটা দিয়েই pay করুন। আপনার দেশের currency-তে converted amount-ই দেবেন। কখনোই chat-এ কারো personal number-এ টাকা পাঠাবেন না।",
      banglish: "Payment duibhabe: bKash ar Stripe (Visa/Mastercard/Amex). Checkout-e duto option-i shobshomoy khola thake — jeta ache seta diyei pay korun. Apnar desher currency-te converted amount-i diben. Kokhonoi chat-e karo personal number-e taka pathaben na.",
      en: "Payment is by bKash or Stripe (Visa/Mastercard/Amex). Both options are always open at checkout — pay with whichever you have. You pay the converted amount in your own currency. Never send money to a personal number from chat.",
    },
  },
  {
    keys: ["cash on delivery", "cod", "cash e dibo", "hate peye taka", "ক্যাশ অন ডেলিভারি", "নগদে দিব"],
    answer: {
      bn: "দুঃখিত, Cash on Delivery এখন নেই। Payment শুধু bKash আর Stripe (card) দিয়ে checkout-এ করতে হবে। Payment ছাড়া order confirm হয় না।",
      banglish: "Dukkhito, Cash on Delivery ekhon nai. Payment shudhu bKash ar Stripe (card) diye checkout-e korte hobe. Payment chara order confirm hoy na.",
      en: "Sorry, Cash on Delivery is not available yet. Payment is only by bKash or Stripe (card) at checkout. Orders are not confirmed without payment.",
    },
  },
  {
    keys: ["nagad", "rocket", "নগদে", "রকেটে"],
    answer: {
      bn: "Nagad/Rocket এখন supported না — payment শুধু bKash আর Stripe (Visa/Mastercard/Amex) দিয়ে হয়। দুটো option-ই checkout-এ সবসময় পাবেন।",
      banglish: "Nagad/Rocket ekhon supported na — payment shudhu bKash ar Stripe (Visa/Mastercard/Amex) diye hoy. Duto option-i checkout-e shobshomoy paben.",
      en: "Nagad/Rocket are not supported yet — payment is only by bKash or Stripe (Visa/Mastercard/Amex). Both options are always available at checkout.",
    },
  },
  {
    keys: ["installment", "kisti", "emi", "কিস্তি"],
    answer: {
      bn: "কিস্তি/EMI এখন নেই — পুরো amount checkout-এ bKash বা Stripe দিয়ে একবারে pay করতে হবে। Coupon থাকলে checkout-এ discount পেতে পারেন।",
      banglish: "Kisti/EMI ekhon nai — puro amount checkout-e bKash ba Stripe diye ekbare pay korte hobe. Coupon thakle checkout-e discount pete paren.",
      en: "Installments/EMI are not available yet — the full amount is paid at checkout by bKash or Stripe. A coupon, if you have one, gives a discount at checkout.",
    },
  },
  {
    keys: ["coupon", "discount code", "promo", "offer code", "কুপন", "ডিসকাউন্ট"],
    answer: {
      bn: "Coupon থাকলে checkout page-এ code বসিয়ে Apply করুন — discount হিসাব হয়ে total কমে যাবে। Festival offer চললে homepage-এ banner/popup-এ দেখতে পাবেন।",
      banglish: "Coupon thakle checkout page-e code bosiye Apply korun — discount hisab hoye total kome jabe. Festival offer cholle homepage-e banner/popup-e dekhte paben.",
      en: "If you have a coupon, enter the code at checkout and tap Apply — the discount is calculated and the total drops. Festival offers appear as a banner/popup on the homepage.",
    },
  },
  {
    keys: ["festival", "offer ache", "eid offer", "sale kobe", "অফার", "ঈদ", "ছাড়"],
    answer: {
      bn: "Festival-এর সময় Opperd-এর theme বদলে যায় আর offer banner/popup আসে — homepage-এই দেখতে পাবেন। Coupon code থাকলে checkout-এ বসালেই discount পাবেন।",
      banglish: "Festival-er shomoy Opperd-er theme bodle jay ar offer banner/popup ashe — homepage-ei dekhte paben. Coupon code thakle checkout-e bosalei discount paben.",
      en: "During festivals Opperd switches theme and shows an offer banner/popup on the homepage. Enter a coupon code at checkout to get the discount.",
    },
  },
  {
    keys: ["order track", "tracking", "order status", "amar order koi", "order kothay", "অর্ডার কোথায়", "ট্র্যাকিং", "ডেলিভারি কবে পাব"],
    answer: {
      bn: "Login করে Orders page খুলুন (opperd.com/orders)। প্রতিটা order-এ live status দেখাবে — Placed → Paid → Processing → Shipped → Out for delivery → Delivered → Completed, তারিখসহ।",
      banglish: "Login kore Orders page khulun (opperd.com/orders). Protita order-e live status dekhabe — Placed → Paid → Processing → Shipped → Out for delivery → Delivered → Completed, tarikh shoho.",
      en: "Login and open the Orders page (opperd.com/orders). Each order shows live status — Placed → Paid → Processing → Shipped → Out for delivery → Delivered → Completed, with dates.",
    },
  },
  {
    keys: ["order cancel", "cancel korbo", "batil", "অর্ডার বাতিল", "ক্যানসেল"],
    answer: {
      bn: "Order cancel করতে order ID-টা এখানে লিখুন — admin check করে cancel করবে, product আবার available হয়ে যাবে। Payment হয়ে থাকলে refund original payment method-এ ফেরত যাবে।",
      banglish: "Order cancel korte order ID-ta ekhane likhun — admin check kore cancel korbe, product abar available hoye jabe. Payment hoye thakle refund original payment method-e ferot jabe.",
      en: "To cancel, write your order ID here — admin will check and cancel it, and the product becomes available again. If you already paid, the refund goes back to your original payment method.",
    },
    needsAdmin: true,
  },
  {
    keys: ["refund koto din", "refund time", "kobe pabo taka ferot"],
    answer: {
      bn: "Admin approve করার পর refund original payment method-এ পাঠানো হয় — bKash-এ সাধারণত দ্রুত, card-এ bank অনুযায়ী কয়েক working day লাগতে পারে। Order ID দিয়ে জিজ্ঞেস করলে admin status জানিয়ে দেবে।",
      banglish: "Admin approve korar por refund original payment method-e pathano hoy — bKash-e shadharonoto druto, card-e bank onujayi koyek working day lagte pare. Order ID diye jiggesh korle admin status janiye dibe.",
      en: "After admin approval the refund is sent to your original payment method — usually fast on bKash, a few working days on card depending on the bank. Ask with your order ID and admin will confirm the status.",
    },
  },
  {
    keys: ["refund", "taka ferot", "money back", "return korbo", "ফেরত", "রিফান্ড", "টাকা ফেরত"],
    answer: {
      bn: "Product না পৌঁছালে, damaged এলে বা ভুল product এলে ৩ দিনের মধ্যে জানালে refund পাবেন। Refund admin approval-এর পর original payment method-এই (bKash/card) ফেরত যায়। Order ID-টা এখানে লিখুন, admin check করবে।",
      banglish: "Product na pouchhale, damaged ele ba bhul product ele 3 diner moddhe janale refund paben. Refund admin approval-er por original payment method-ei (bKash/card) ferot jay. Order ID-ta ekhane likhun, admin check korbe.",
      en: "If the product does not arrive, arrives damaged, or is the wrong item, tell us within 3 days for a refund. After admin approval it returns to your original payment method (bKash/card). Write your order ID here and admin will check.",
    },
    needsAdmin: true,
  },
  {
    keys: ["delivery", "shipping", "courier", "koto din lagbe", "delivery charge", "ডেলিভারি", "কত দিন লাগবে", "ডেলিভারি চার্জ"],
    answer: {
      bn: "Delivery-র সময় seller আর আপনার location অনুযায়ী — প্রতিটা product page-এ estimated delivery days লেখা থাকে। Delivery charge থাকলে checkout-এ total-এর সাথে পরিষ্কার দেখাবে, লুকানো charge নেই। Orders page-এ প্রতিটা ধাপ track করতে পারবেন।",
      banglish: "Delivery time seller ar apnar location onujayi — protita product page-e estimated delivery days lekha thake. Delivery charge thakle checkout-e total-er sathe porishkar dekhabe, lukano charge nai. Orders page-e protita dhap track korte parben.",
      en: "Delivery time depends on the seller and your location — each product page shows the estimated delivery days. Any delivery charge is shown clearly in the checkout total, nothing hidden. Track every step on the Orders page.",
    },
  },
  {
    keys: ["international", "bidesh theke", "outside bangladesh", "delivery abroad", "বিদেশ"],
    answer: {
      bn: "Location set করলে সেই দেশের currency-তে দাম দেখাবে, payment-ও converted amount-এ হবে — bKash বা Stripe যেটা আছে। Delivery seller-এর উপর নির্ভর করে, product page-এ delivery days দেখে নিন।",
      banglish: "Location set korle sei desher currency-te dam dekhabe, payment-o converted amount-e hobe — bKash ba Stripe jeta ache. Delivery seller-er upor nirbhor kore, product page-e delivery days dekhe nin.",
      en: "Set your location and prices show in that country's currency; payment is also the converted amount, by bKash or Stripe, whichever you have. Delivery depends on the seller — check the delivery days on the product page.",
    },
  },
  {
    keys: ["login problem", "login hocche na", "dhukte parchi na", "sign in problem", "লগইন হচ্ছে না", "ঢুকতে পারছি না"],
    answer: {
      bn: "Login না হলে: ১) Email spelling দেখুন। ২) Password ভুলে গেলে 'Forgot password' চাপুন। ৩) Email verify না হলে OTP দিয়ে verify করুন। ৪) Google দিয়েও sign in করা যায় — Facebook/Instagram browser-এ কাজ না করলে Chrome-এ খুলুন। কোন error দেখাচ্ছে এখানে লিখুন।",
      banglish: "Login na hole: 1) Email spelling dekhun. 2) Password bhule gele 'Forgot password' chapun. 3) Email verify na hole OTP diye verify korun. 4) Google diyeo sign in kora jay — Facebook/Instagram browser-e kaj na korle Chrome-e khulun. Kon error dekhacche ekhane likhun.",
      en: "If login fails: 1) Check the email spelling. 2) Use 'Forgot password' if you forgot it. 3) Verify your email with the OTP if unverified. 4) Google sign-in also works — open Chrome if the Facebook/Instagram browser blocks it. Write the exact error here.",
    },
  },
  {
    keys: ["otp ashe na", "otp pai nai", "code ashe na", "verification code", "ওটিপি আসে না", "কোড পাইনি"],
    answer: {
      bn: "OTP না এলে spam/junk folder দেখুন, email ঠিক লিখেছেন কিনা মিলিয়ে Resend OTP চাপুন। একটু সময় দিয়ে আবার try করুন। তবু না এলে account-এর email-টা (password ছাড়া) এখানে লিখুন — OTP কখনো কারো সাথে share করবেন না।",
      banglish: "OTP na ele spam/junk folder dekhun, email thik likhechen kina miliye Resend OTP chapun. Ektu shomoy diye abar try korun. Tobu na ele account-er email-ta (password chara) ekhane likhun — OTP kokhono karo sathe share korben na.",
      en: "If the OTP does not arrive, check spam/junk, confirm the email spelling, then tap Resend OTP and wait a little. Still nothing? Write your account email here (never the password) — and never share an OTP with anyone.",
    },
  },
  {
    keys: ["password bhule", "forgot password", "password reset", "পাসওয়ার্ড ভুলে", "পাসওয়ার্ড বদলাব"],
    answer: {
      bn: "Login page-এ 'Forgot password' চাপুন — email-এ OTP যাবে, সেটা দিয়ে নতুন password set করতে পারবেন। Login থাকা অবস্থায় Settings থেকেও password বদলানো যায়।",
      banglish: "Login page-e 'Forgot password' chapun — email-e OTP jabe, seta diye notun password set korte parben. Login thaka obosthay Settings thekeo password bodlano jay.",
      en: "Tap 'Forgot password' on the login page — an OTP goes to your email to set a new password. While logged in, you can also change it from Settings.",
    },
  },
  {
    keys: ["google login", "google diye", "gmail diye login", "গুগল লগইন"],
    answer: {
      bn: "হ্যাঁ, login/join page-এ Google button আছে। Mobile-এ Facebook/Instagram-এর ভিতরের browser-এ Google block থাকে, তখন Chrome-এ opperd.com খুলে try করুন। Button কাজ না করলে page reload করে আবার চাপুন।",
      banglish: "Ha, login/join page-e Google button ache. Mobile-e Facebook/Instagram-er bhitorer browser-e Google block thake, tokhon Chrome-e opperd.com khule try korun. Button kaj na korle page reload kore abar chapun.",
      en: "Yes, there is a Google button on the login/join page. Google is blocked inside Facebook/Instagram in-app browsers on mobile — open opperd.com in Chrome instead. If the button does nothing, reload and tap again.",
    },
  },
  {
    keys: ["account khulbo", "sign up", "register", "join korbo", "অ্যাকাউন্ট খুলব", "রেজিস্টার"],
    answer: {
      bn: "Account খোলা ফ্রি: Join page-এ Customer বা Seller tab বেছে নাম, email, password দিন। Email-এ OTP যাবে, verify করলেই account ready। Seller হতে NID লাগবে, Customer হতে কিছুই লাগে না।",
      banglish: "Account khola free: Join page-e Customer ba Seller tab beche naam, email, password din. Email-e OTP jabe, verify korlei account ready. Seller hote NID lagbe, Customer hote kichui lage na.",
      en: "Opening an account is free: on the Join page choose Customer or Seller, enter name, email and password. An OTP goes to your email; verify it and the account is ready. Sellers need an NID, customers need nothing extra.",
    },
  },
  {
    keys: ["account delete", "delete account", "deactivate", "account bondho", "অ্যাকাউন্ট ডিলিট", "বন্ধ করব"],
    answer: {
      bn: "Account deactivate/delete Settings page থেকে করা যায় — login করে Settings-এ গিয়ে নিচের দিকে option পাবেন। Delete করলে profile আর product public থেকে সরে যাবে। সমস্যা হলে এখানে লিখুন।",
      banglish: "Account deactivate/delete Settings page theke kora jay — login kore Settings-e giye nicher dike option paben. Delete korle profile ar product public theke shore jabe. Somossa hole ekhane likhun.",
      en: "Deactivate/delete is in Settings — login, open Settings and scroll down for the option. Deleting removes your profile and products from public view. Write here if you get stuck.",
    },
  },
  {
    keys: ["profile", "settings", "photo change", "name change", "username", "প্রোফাইল", "সেটিংস", "ছবি বদলাব"],
    answer: {
      bn: "Profile icon চাপলেই profile page — সেখান থেকে Dashboard আর Settings। Settings-এ ছবি, নাম, username, bio, phone, address, privacy, notification, language আর appearance বদলানো যায়।",
      banglish: "Profile icon chaplei profile page — sekhan theke Dashboard ar Settings. Settings-e chobi, naam, username, bio, phone, address, privacy, notification, language ar appearance bodlano jay.",
      en: "Tap the profile icon for your profile page, with Dashboard and Settings links. In Settings you can change photo, name, username, bio, phone, address, privacy, notifications, language and appearance.",
    },
  },
  {
    keys: ["language", "bhasha", "bangla korbo", "english korbo", "ভাষা", "বাংলা করব"],
    answer: {
      bn: "Navbar-এর উপরে language selector আছে — বাংলা, English সহ ৪৪টা ভাষা। ভাষা বেছে নিলে page reload হয়ে পুরো website, product-এর নামসহ, সেই ভাষায় দেখাবে। Settings থেকেও বদলানো যায়।",
      banglish: "Navbar-er upore language selector ache — Bangla, English shoho 44ta bhasha. Bhasha beche nile page reload hoye puro website, product-er naam shoho, sei bhashay dekhabe. Settings thekeo bodlano jay.",
      en: "The language selector is at the top of the navbar — 44 languages including Bangla and English. Pick one and the page reloads fully in that language, product names included. You can also change it in Settings.",
    },
  },
  {
    keys: ["currency", "taka te dam", "euro", "dollar", "মুদ্রা", "টাকায় দাম"],
    answer: {
      bn: "Location অনুযায়ী currency বদলায় — Bangladesh হলে ৳, Germany হলে €, USA হলে $। Navbar থেকে location বদলালেই সব দাম converted হয়ে দেখাবে, payment-ও সেই converted amount-এই হবে।",
      banglish: "Location onujayi currency bodlay — Bangladesh hole ৳, Germany hole €, USA hole $. Navbar theke location bodlalei shob dam converted hoye dekhabe, payment-o sei converted amount-ei hobe.",
      en: "Currency follows your location — ৳ for Bangladesh, € for Germany, $ for the USA. Change location in the navbar and all prices convert; payment is also charged at that converted amount.",
    },
  },
  {
    keys: ["location set", "nearby", "kacher product", "pabna", "dhaka product", "লোকেশন", "কাছের"],
    answer: {
      bn: "Navbar থেকে location set করলে (Pabna, Dhaka, Berlin সহ অনেক শহর) কাছের seller-এর product আগে দেখাবে, বাকিগুলোও থাকবে। প্রথমবার দেশ auto-detect হয়, চাইলে নিজে বদলে নিতে পারেন।",
      banglish: "Navbar theke location set korle (Pabna, Dhaka, Berlin shoho onek shohor) kacher seller-er product age dekhabe, bakiguloo thakbe. Prothombar desh auto-detect hoy, chaile nije bodle nite paren.",
      en: "Set your location in the navbar (Pabna, Dhaka, Berlin and many more) and nearby sellers' products come first; the rest still show. Your country auto-detects on first visit and you can change it anytime.",
    },
  },
  {
    keys: ["dark mode", "light mode", "theme change", "ডার্ক মোড", "থিম"],
    answer: {
      bn: "Navbar-এর উপরে dark/light switch আছে — চাপলেই theme বদলাবে। Settings-এ Light/Dark/System বেছে রাখাও যায়, System হলে phone-এর theme অনুযায়ী চলবে।",
      banglish: "Navbar-er upore dark/light switch ache — chaplei theme bodlabe. Settings-e Light/Dark/System beche rakhao jay, System hole phone-er theme onujayi cholbe.",
      en: "There is a dark/light switch at the top of the navbar. You can also pick Light/Dark/System in Settings — System follows your phone theme.",
    },
  },
  {
    keys: ["cart", "add to cart", "checkout problem", "checkout hocche na", "কার্ট", "চেকআউট"],
    answer: {
      bn: "Add to Cart চাপলে product cart-এ যোগ হবে, cart save থাকে। Checkout-এ সমস্যা হলে login আছে কিনা দেখুন; payment fail হলে Orders page থেকে আবার payment try করা যায়। টাকা কাটা গেলে order ID এখানে লিখুন।",
      banglish: "Add to Cart chaple product cart-e jog hobe, cart save thake. Checkout-e somossa hole login ache kina dekhun; payment fail hole Orders page theke abar payment try kora jay. Taka kata gele order ID ekhane likhun.",
      en: "Add to Cart puts the product in your cart, and the cart is saved. If checkout fails, check you are logged in; a failed payment can be retried from the Orders page. If money was taken, write your order ID here.",
    },
  },
  {
    keys: ["stock out", "stock nai", "available ache", "quantity", "স্টক আউট", "স্টক আছে"],
    answer: {
      bn: "Product card-এই stock দেখা যায় — 'N in stock' মানে কেনা যাবে, 'Stock out' badge থাকলে এখন কেনা যাবে না। কোন product খুঁজছেন নামটা লিখুন, real stock সহ খুঁজে দিচ্ছি।",
      banglish: "Product card-ei stock dekha jay — 'N in stock' mane kena jabe, 'Stock out' badge thakle ekhon kena jabe na. Kon product khujchen naamta likhun, real stock shoho khuje dicchi.",
      en: "Stock shows on the product card — 'N in stock' means buyable, a 'Stock out' badge means it cannot be bought right now. Write the product name and I will search with real stock.",
    },
  },
  {
    keys: ["like", "review", "comment", "rating", "star", "লাইক", "রিভিউ", "কমেন্ট"],
    answer: {
      bn: "Card-এ heart চেপে like করা যায়, double tap-ও হয়। Star review আর comment product-এর View Details page-এ — login করে review দিতে পারবেন, নিজের product-এ review দেওয়া যায় না।",
      banglish: "Card-e heart chepe like kora jay, double tap-o hoy. Star review ar comment product-er View Details page-e — login kore review dite parben, nijer product-e review deya jay na.",
      en: "Like with the heart on the card, or double-tap the image. Star reviews and comments live on the product's View Details page — login to review; you cannot review your own product.",
    },
  },
  {
    keys: ["wishlist", "save product", "favorite", "সেভ", "পছন্দের"],
    answer: {
      bn: "Product card-এর save icon চাপলে product save হয়ে থাকবে, পরে profile থেকে দেখতে পাবেন। Like করা product-ও profile grid-এ like count সহ দেখায়।",
      banglish: "Product card-er save icon chaple product save hoye thakbe, pore profile theke dekhte paben. Like kora product-o profile grid-e like count shoho dekhay.",
      en: "Tap the save icon on a product card to keep it for later in your profile. Liked products also show on your profile grid with their like count.",
    },
  },
  {
    keys: ["category", "ki ki product", "ki pawa jay", "ক্যাটাগরি", "কী কী পাওয়া যায়"],
    answer: {
      bn: "Category: Electronics, Furniture, Vehicles, Fashion, Home, Sports, Baby & Kids আর Music। নতুন আর second-hand দুই ধরনের product-ই পাবেন। কোনটা খুঁজছেন লিখুন, খুঁজে দিচ্ছি।",
      banglish: "Category: Electronics, Furniture, Vehicles, Fashion, Home, Sports, Baby & Kids ar Music. Notun ar second-hand dui dhoroner product-i paben. Konta khujchen likhun, khuje dicchi.",
      en: "Categories: Electronics, Furniture, Vehicles, Fashion, Home, Sports, Baby & Kids and Music. Both new and second-hand products are available. Tell me what you are looking for and I will search.",
    },
  },
  {
    keys: ["second hand", "used product", "new product", "purano", "সেকেন্ড হ্যান্ড", "নতুন পণ্য", "পুরানো"],
    answer: {
      bn: "Second-hand আর first-hand (নতুন) দুইটাই বিক্রি হয়। প্রতিটা product-এ condition লেখা থাকে — New, Like New, Good, Fair বা For Parts। কেনার আগে description আর ছবি ভালো করে দেখে নিন।",
      banglish: "Second-hand ar first-hand (notun) duitai bikri hoy. Protita product-e condition lekha thake — New, Like New, Good, Fair ba For Parts. Kenar age description ar chobi bhalo kore dekhe nin.",
      en: "Both second-hand and first-hand (new) products are sold. Each product shows its condition — New, Like New, Good, Fair or For Parts. Check the description and photos before buying.",
    },
  },
  {
    keys: ["dam kombe", "negotiate", "bargain", "kom dam", "দাম কমবে", "দরদাম"],
    answer: {
      bn: "দাম seller-এর দেওয়া fixed price — checkout-এ সেই দামেই payment হয়। তবু product page-এর comment-এ seller-কে জিজ্ঞেস করতে পারেন। Coupon থাকলে checkout-এ discount পাবেন।",
      banglish: "Dam seller-er deya fixed price — checkout-e sei damei payment hoy. Tobu product page-er comment-e seller-ke jiggesh korte paren. Coupon thakle checkout-e discount paben.",
      en: "Prices are the seller's fixed price, paid as shown at checkout. You can still ask the seller in the product page comments. A coupon gives a discount at checkout.",
    },
  },
  {
    keys: ["warranty", "guarantee", "ওয়ারেন্টি", "গ্যারান্টি"],
    answer: {
      bn: "Warranty product আর seller অনুযায়ী আলাদা — description-এ লেখা থাকে। না পৌঁছানো, damaged বা ভুল product-এর ক্ষেত্রে ৩ দিনের মধ্যে জানালে refund policy প্রযোজ্য।",
      banglish: "Warranty product ar seller onujayi alada — description-e lekha thake. Na pouchhano, damaged ba bhul product-er khetre 3 diner moddhe janale refund policy projojjo.",
      en: "Warranty varies by product and seller — it is stated in the description. For non-delivery, damage or wrong items, the refund policy applies if you tell us within 3 days.",
    },
  },
  {
    keys: ["scam", "fraud", "protarona", "bhuwa", "প্রতারণা", "ভুয়া", "ঠক"],
    answer: {
      bn: "সাবধান: শুধু Opperd checkout (bKash/Stripe) দিয়ে payment করুন। কেউ personal number-এ টাকা, OTP বা password চাইলে দেবেন না — সেটা scam। এমন কেউ message দিলে এখানে জানান, block করে দেব।",
      banglish: "Sabdhan: shudhu Opperd checkout (bKash/Stripe) diye payment korun. Keu personal number-e taka, OTP ba password chaile diben na — seta scam. Emon keu message dile ekhane janan, block kore dibo.",
      en: "Stay safe: only pay through Opperd checkout (bKash/Stripe). If anyone asks for money to a personal number, an OTP or your password, it is a scam — never share. Report them here and we will block them.",
    },
  },
  {
    keys: ["report", "complain", "ovijog", "রিপোর্ট", "অভিযোগ"],
    answer: {
      bn: "অভিযোগটা বিস্তারিত এখানে লিখুন — product/order ID থাকলে সেটাও দিন। Admin team-এর কাছে পাঠিয়ে দিচ্ছি, reply এই chat-এই আসবে।",
      banglish: "Ovijogta bistarito ekhane likhun — product/order ID thakle setao din. Admin team-er kache pathiye dicchi, reply ei chat-ei ashbe.",
      en: "Write the complaint in detail here, with the product/order ID if you have it. I am sending it to the admin team; their reply will appear in this chat.",
    },
    needsAdmin: true,
  },
  {
    keys: ["app ache", "mobile app", "android app", "অ্যাপ আছে"],
    answer: {
      bn: "আলাদা app এখন নেই — opperd.com mobile browser-এই app-এর মতো চলে, bottom navigation সহ। 'Add to Home screen' করলে icon দিয়ে সরাসরি খুলতে পারবেন।",
      banglish: "Alada app ekhon nai — opperd.com mobile browser-ei app-er moto chole, bottom navigation shoho. 'Add to Home screen' korle icon diye shorashori khulte parben.",
      en: "There is no separate app yet — opperd.com runs like an app in the mobile browser, with bottom navigation. Use 'Add to Home screen' to open it from an icon.",
    },
  },
  {
    keys: ["job", "chakri", "career", "চাকরি"],
    answer: {
      bn: "চাকরির তথ্য এই chat থেকে দেওয়া যায় না। তবে seller হিসেবে ফ্রি দোকান খুলে আয় শুরু করতে পারেন — Seller account খুলতে NID লাগবে। অন্য দরকার হলে লিখুন, admin-এর কাছে পাঠিয়ে দেব।",
      banglish: "Chakrir tottho ei chat theke deya jay na. Tobe seller hishebe free dokan khule aay shuru korte paren — Seller account khulte NID lagbe. Onno dorkar hole likhun, admin-er kache pathiye dibo.",
      en: "Job information is not available through this chat. But you can start earning with a free seller shop — a Seller Account needs an NID. For anything else, write here and I will pass it to admin.",
    },
  },
  {
    keys: ["dhonnobad", "thank", "thanks", "শুকরিয়া", "ধন্যবাদ"],
    answer: {
      bn: "আপনাকেও ধন্যবাদ! আর কিছু জানার থাকলে জিজ্ঞেস করুন — product, order, payment, selling সব বিষয়েই সাহায্য করতে পারি।",
      banglish: "Apnakeo dhonnobad! Ar kichu janar thakle jiggesh korun — product, order, payment, selling shob bishoyei sahajjo korte pari.",
      en: "Thank you too! Ask me anything else — I can help with products, orders, payment and selling.",
    },
  },
  {
    keys: ["bye", "allah hafez", "বিদায়", "আল্লাহ হাফেজ"],
    answer: {
      bn: "আল্লাহ হাফেজ! দরকার হলে আবার আসবেন — Opperd support সবসময় এখানেই আছে।",
      banglish: "Allah hafez! Dorkar hole abar ashben — Opperd support shobshomoy ekhanei ache.",
      en: "Goodbye! Come back anytime — Opperd support is always here.",
    },
  },
  {
    keys: ["hello", "hi", "hey", "salam", "assalamu", "হ্যালো", "হাই", "আসসালামু", "kemon acho"],
    answer: {
      bn: "হ্যালো! Opperd-এ স্বাগতম। Product, order, payment, delivery, selling বা account — যেকোনো কিছু জিজ্ঞেস করুন, বাংলাতেই উত্তর দেব।",
      banglish: "Hello! Opperd-e shagotom. Product, order, payment, delivery, selling ba account — jekono kichu jiggesh korun, Banglish-ei uttor dibo.",
      en: "Hello! Welcome to Opperd. Ask me anything about products, orders, payment, delivery, selling or your account.",
    },
  },
  {
    keys: ["help", "sahajjo", "problem", "somossa", "সাহায্য", "সমস্যা"],
    answer: {
      bn: "অবশ্যই, সমস্যাটা বিস্তারিত লিখুন — product, order, payment, login নাকি selling নিয়ে? উত্তর দিতে না পারলে সরাসরি admin team-এর কাছে পাঠিয়ে দেব, reply এই chat-এই আসবে।",
      banglish: "Obosshoi, somossata bistarito likhun — product, order, payment, login naki selling niye? Uttor dite na parle shorashori admin team-er kache pathiye dibo, reply ei chat-ei ashbe.",
      en: "Of course — describe the problem in detail: is it about a product, order, payment, login or selling? If I cannot answer, I will send it straight to the admin team and their reply will appear here.",
    },
  },
];

// Website-er baire ekebare aproashongik proshno: bhodro bhabe na bola.
const OFF_TOPIC_KEYS = [
  "weather", "abohawa", "আবহাওয়া", "football", "cricket", "খেলা", "movie",
  "cinema", "সিনেমা", "song", "gaan", "গান", "joke", "কৌতুক", "homework",
  "math solve", "অংক", "politics", "রাজনীতি", "news today", "খবর",
  "recipe", "রান্না", "horoscope", "রাশিফল", "poem", "কবিতা", "story bolo",
  "গল্প বলো", "girlfriend", "boyfriend", "biye korbo", "lottery number",
];

const OFF_TOPIC_REPLY: Record<Lang, string> = {
  bn: "দুঃখিত, আমি Opperd support — এই বিষয়ে সাহায্য করতে পারব না। তবে website-এর product, order, payment, delivery, selling বা account নিয়ে যেকোনো প্রশ্নের উত্তর দিতে পারি। Admin-এর সাথে কথা বলতে চাইলে 'admin' লিখুন।",
  banglish: "Dukkhito, ami Opperd support — ei bishoye sahajjo korte parbo na. Tobe website-er product, order, payment, delivery, selling ba account niye jekono proshner uttor dite pari. Admin-er sathe kotha bolte chaile 'admin' likhun.",
  en: "Sorry, I am Opperd support and cannot help with that topic. But I can answer anything about the website — products, orders, payment, delivery, selling or your account. Write 'admin' to talk to the admin team.",
};

const UNKNOWN_REPLY: Record<Lang, string> = {
  bn: "ধন্যবাদ! এই প্রশ্নটার উত্তর আমি নিজে দিতে পারলাম না, তাই Opperd admin team-এর কাছে পাঠিয়ে দিয়েছি। তাদের reply এই chat-এই আসবে।",
  banglish: "Dhonnobad! Ei proshnotar uttor ami nije dite parlam na, tai Opperd admin team-er kache pathiye diyechi. Tader reply ei chat-ei ashbe.",
  en: "Thanks! I could not answer that myself, so I sent it to the Opperd admin team. Their reply will appear right here in this chat.",
};

const ruleAnswer = (
  message: string,
  lang: Lang,
): { reply: string; needsAdmin: boolean } | null => {
  const text = normalize(message);
  const words = wordsOf(message);
  let best: Rule | null = null;
  let bestScore = 0;
  for (const rule of RULES) {
    const score = scoreRule(text, words, rule);
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }
  if (best && bestScore >= 3) {
    return { reply: best.answer[lang], needsAdmin: Boolean(best.needsAdmin) };
  }
  return null;
};

const offTopicAnswer = (message: string, lang: Lang): string | null => {
  const text = normalize(message);
  const words = wordsOf(message);
  const hit = OFF_TOPIC_KEYS.some((key) => {
    const k = normalize(key);
    return k.includes(" ")
      ? text.includes(k)
      : words.some((w) => wordMatches(w, k));
  });
  return hit ? OFF_TOPIC_REPLY[lang] : null;
};

// ---- Product search: nam, category, description, tag — sob diye khuje ----
const STOP_WORDS = new Set([
  "the", "and", "for", "with", "please", "want", "need", "buy", "price",
  "ache", "achi", "chai", "lagbe", "kinbo", "kinte", "dam", "koto", "taka",
  "product", "products", "pawa", "jabe", "ki", "kivabe", "amar", "ami",
  "apnar", "ekta", "kono", "hobe", "korbo", "dao", "din", "dekhao",
  "আছে", "চাই", "লাগবে", "কিনব", "দাম", "কত", "টাকা", "কী", "আমার",
  "একটা", "কোনো", "দাও", "দেখাও", "পাওয়া", "যাবে",
]);

const CATEGORY_ALIASES: Record<string, string> = {
  electronics: "Electronics", electronic: "Electronics", gadget: "Electronics",
  phone: "Electronics", mobile: "Electronics", laptop: "Electronics",
  computer: "Electronics", tv: "Electronics", ইলেকট্রনিক্স: "Electronics",
  furniture: "Furniture", sofa: "Furniture", chair: "Furniture",
  table: "Furniture", bed: "Furniture", আসবাব: "Furniture", সোফা: "Furniture",
  vehicle: "Vehicles", car: "Vehicles", bike: "Vehicles",
  motorcycle: "Vehicles", গাড়ি: "Vehicles", বাইক: "Vehicles",
  fashion: "Fashion", dress: "Fashion", shirt: "Fashion", shoes: "Fashion",
  পোশাক: "Fashion", জামা: "Fashion", জুতা: "Fashion",
  home: "Home", kitchen: "Home", রান্নাঘর: "Home",
  sports: "Sports", খেলাধুলা: "Sports",
  baby: "Baby & Kids", kids: "Baby & Kids", বাচ্চা: "Baby & Kids",
  music: "Music", guitar: "Music", গিটার: "Music", বাদ্যযন্ত্র: "Music",
};

const productSearchAnswer = async (message: string, lang: Lang): Promise<string | null> => {
  const words = wordsOf(message)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 6);
  if (words.length === 0) return null;

  const categoryNames = [
    ...new Set(
      words.map((w) => CATEGORY_ALIASES[w]).filter(Boolean) as string[],
    ),
  ];
  const searchWords = words.filter((w) => !CATEGORY_ALIASES[w]);

  const or: Record<string, unknown>[] = [];
  for (const word of searchWords) {
    or.push({ productTitle: { contains: word, mode: "insensitive" } });
    or.push({ description: { contains: word, mode: "insensitive" } });
    or.push({ tags: { has: word } });
  }
  for (const name of categoryNames) {
    or.push({ category: { name: { contains: name, mode: "insensitive" } } });
  }
  if (or.length === 0) return null;

  const products = await prisma.product.findMany({
    where: {
      isDeleted: false,
      status: { in: [ProductStatus.ACTIVE, ProductStatus.OUT_OF_STOCK] },
      OR: or as never,
    },
    select: {
      id: true,
      productTitle: true,
      price: true,
      currency: true,
      quantity: true,
      status: true,
      category: { select: { name: true } },
    },
    take: 5,
    orderBy: [{ likeCount: "desc" }, { createdAt: "desc" }],
  });
  if (products.length === 0) return null;
  const lines = products.map((p) => {
    const stock =
      p.status === ProductStatus.OUT_OF_STOCK || p.quantity <= 0
        ? "Stock out"
        : `${p.quantity} in stock`;
    return `• ${p.productTitle} (${p.category.name}) — ${p.currency} ${Number(p.price)} (${stock}) — opperd.com/products/${p.id}`;
  });
  const intro: Record<Lang, string> = {
    bn: "আপনার জন্য Opperd-এ এগুলো পেয়েছি:",
    banglish: "Apnar jonno Opperd-e egulo peyechi:",
    en: "Here is what I found on Opperd:",
  };
  const outro: Record<Lang, string> = {
    bn: "কিনতে link-এ গিয়ে Buy Now চাপুন।",
    banglish: "Kinte link-e giye Buy Now chapun.",
    en: "Open the link and tap Buy Now to order.",
  };
  return `${intro[lang]}\n${lines.join("\n")}\n${outro[lang]}`;
};

// AI route (ENV-te key thaklei cholbe, na hole null -> knowledge base)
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
              "You are Opperd support assistant for opperd.com, a Bangladeshi marketplace (second-hand and new products). Payment: bKash and Stripe only, buyer pays converted amount in own currency. Never ask for OTP, password, or personal payment numbers. Answer briefly in the customer's language (Bangla, Banglish or English).",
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
  const lang = detectLang(body);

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
      reply = {
        bn: "বারবার spam/scam ধরনের message পাঠানোয় chat ১ ঘণ্টার জন্য block করা হয়েছে। Opperd support কখনো OTP, password বা personal payment number চায় না।",
        banglish: "Barbar spam/scam dhoroner message pathanoay chat 1 ghontar jonno block kora hoyeche. Opperd support kokhono OTP, password ba personal payment number chay na.",
        en: "Your chat has been temporarily blocked for 1 hour due to repeated spam/scam patterns. Opperd support never asks for OTP, password or personal payment numbers.",
      }[lang];
    } else {
      reply = {
        bn: "এই message-টা spam/scam ধরনের (link, phone বা payment number) মনে হওয়ায় block করা হয়েছে। Opperd নিয়ে আসল প্রশ্নটা লিখুন — product, order, payment বা account। বারবার এমন পাঠালে chat temporary block হয়ে যাবে।",
        banglish: "Ei message-ta spam/scam dhoroner (link, phone ba payment number) mone howay block kora hoyeche. Opperd niye asol proshnota likhun — product, order, payment ba account. Barbar emon pathale chat temporary block hoye jabe.",
        en: "That message looks like spam/scam content (link, phone or payment number), so it was blocked. Please write your real question about Opperd — product, order, payment or account. Repeating this will temporarily block the chat.",
      }[lang];
    }
  } else if (repeats >= 3) {
    await blockVisitor(visitorId, "repeated message", 30);
    reply = {
      bn: "একই message বারবার পাঠানোয় chat ৩০ মিনিটের জন্য বন্ধ রাখা হয়েছে। আপনার প্রশ্ন আমাদের কাছে আছে — admin-এর reply এখানেই আসবে।",
      banglish: "Ek-i message barbar pathanoay chat 30 minute-er jonno bondho rakha hoyeche. Apnar proshno amader kache ache — admin-er reply ekhanei ashbe.",
      en: "You sent the same message many times, so chat is paused for 30 minutes. Your question is already with us — the admin reply will appear here.",
    }[lang];
    needsAdmin = true;
  } else {
    const ai = await aiAnswer(body);
    if (ai) {
      reply = ai;
    } else {
      const ruled = ruleAnswer(body, lang);
      const product = ruled ? null : await productSearchAnswer(body, lang);
      const offTopic = ruled || product ? null : offTopicAnswer(body, lang);
      if (ruled) {
        reply = ruled.reply;
        needsAdmin = ruled.needsAdmin;
      } else if (product) {
        reply = product;
      } else if (offTopic) {
        reply = offTopic;
      } else {
        needsAdmin = true;
        reply = UNKNOWN_REPLY[lang];
      }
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
