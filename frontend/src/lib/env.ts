import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

export const env = createEnv({
    clientPrefix: "NEXT_PUBLIC_",

    server: {
        BACKEND_URL: z.string().url().default("http://localhost:5000"),
        FRONTEND_URL: z.string().url().default("http://localhost:3000"),
        AUTH_URL: z.string().url().default("http://localhost:5000"),
    },

    client: {
        NEXT_PUBLIC_BACKEND_URL: z.string().url().default("http://localhost:5000"),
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
