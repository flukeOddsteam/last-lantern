import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/client.js";

export function openDatabase(
  url = process.env.DATABASE_URL || "file:./prisma/dev.db",
) {
  const adapter = /^postgres(ql)?:\/\//.test(url)
    ? new PrismaPg({ connectionString: url })
    : new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}
