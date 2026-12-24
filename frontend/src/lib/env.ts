import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

// Production-e env na thakleo login/API call jeno thik backend-e jay:
// deployed backend URL fallback. Local dev-e localhost.
const isProd = process.env.NODE_ENV === "production";
const BACKEND_FALLBACK = isProd
    ? "https://opperd-server-one.vercel.app"
    : "http://localhost:5000";
const FRONTEND_FALLBACK = isProd
    ? "https://opperd.com"
    : "http://localhost:3000";

export const env = createEnv({
    clientPrefix: "NEXT_PUBLIC_",

    server: {
        BACKEND_URL: z.string().url().default(BACKEND_FALLBACK),
        FRONTEND_URL: z.string().url().default(FRONTEND_FALLBACK),
        AUTH_URL: z.string().url().default(BACKEND_FALLBACK),
    },

    client: {
        NEXT_PUBLIC_BACKEND_URL: z.string().url().default(BACKEND_FALLBACK),
        NEXT_PUBLIC_TEST: z.string().optional(),
        NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.string().optional(),
    },

    runtimeEnv: {
        BACKEND_URL: process.env.BACKEND_URL,
        FRONTEND_URL: process.env.FRONTEND_URL,
        AUTH_URL: process.env.AUTH_URL,
        NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL,
        NEXT_PUBLIC_AUTH_URL: process.env.NEXT_PUBLIC_AUTH_URL,
        NEXT_PUBLIC_TEST: process.env.NEXT_PUBLIC_TEST,
        NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    },
});
