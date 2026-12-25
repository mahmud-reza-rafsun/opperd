import 'dotenv/config';
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

import { PrismaPg } from '@prisma/adapter-pg'

const connectionString = `${process.env.DATABASE_URL}`

// Serverless-e pool chhoto rakhi: beshi connection mane DB-te chap,
// kom hole queue. 5 ta ek instance-er jonno jothesto.
const poolMax = parseInt(process.env.DATABASE_POOL_MAX || "5", 10);
const adapter = new PrismaPg({
  connectionString,
  max: Number.isFinite(poolMax) && poolMax > 0 ? poolMax : 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  keepAlive: true,
})
const prisma = new PrismaClient({ adapter })
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export { prisma }
