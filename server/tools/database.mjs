import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import prisma from "@prisma/internals";
import { bindMigrationAwareSqlAdapterFactory } from "@prisma/driver-adapter-utils";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import pg from "pg";

if (existsSync(".env")) process.loadEnvFile(".env");
const require = createRequire(import.meta.url);
const { PrismaClientTsGenerator } = require("@prisma/client-generator-ts");

async function migratePostgres(url) {
  const connection = new pg.Client({ connectionString: url });
  await connection.connect();
  try {
    await connection.query("BEGIN");
    await connection.query("SELECT pg_advisory_xact_lock(24125067)");
    await connection.query(
      "CREATE TABLE IF NOT EXISTS _lantern_migration (name text PRIMARY KEY, checksum text NOT NULL)",
    );
    const migrations = readdirSync("prisma/migrations")
      .filter((name) => /^\d{3}-.*\.sql$/.test(name))
      .sort();
    for (const name of migrations) {
      const sql = readFileSync(join("prisma/migrations", name), "utf8");
      const checksum = createHash("sha256").update(sql).digest("hex");
      const { rows } = await connection.query(
        "SELECT checksum FROM _lantern_migration WHERE name = $1",
        [name],
      );
      if (rows.length) {
        if (rows[0].checksum !== checksum)
          throw new Error(`Applied migration was edited: ${name}`);
        continue;
      }
      await connection.query(sql);
      await connection.query(
        "INSERT INTO _lantern_migration (name, checksum) VALUES ($1, $2)",
        [name, checksum],
      );
    }
    await connection.query("COMMIT");
  } finally {
    await connection.end();
  }
}

async function setupSqlite(url, schemaPath, datamodel) {
  // Load the engine shipped by the pinned Prisma npm package.
  const runtime = await import("@prisma/schema-engine-wasm/schema_engine_bg");
  const enginePath = join(
    dirname(require.resolve("prisma/package.json")),
    "build/schema_engine_bg.wasm",
  );
  const wasm = await WebAssembly.instantiate(readFileSync(enginePath), {
    "./schema_engine_bg.js": runtime,
  });
  runtime.__wbg_set_wasm(wasm.instance.exports);
  wasm.instance.exports.__wbindgen_start();
  const engine = await runtime.SchemaEngine.new(
    { datamodels: [[schemaPath, datamodel]] },
    () => {},
    bindMigrationAwareSqlAdapterFactory(new PrismaBetterSqlite3({ url })),
  );
  try {
    const result = await engine.schemaPush({
      force: false,
      schema: { files: [{ path: schemaPath, content: datamodel }] },
      filters: { externalTables: [], externalEnums: [] },
    });
    if (result.unexecutable.length || result.warnings.length)
      throw new Error([...result.unexecutable, ...result.warnings].join("\n"));
  } finally {
    engine.free();
  }
}

const url = process.env.DATABASE_URL || "file:./prisma/dev.db";
const postgres = /^postgres(ql)?:\/\//.test(url);
const schemaPath = resolve(
  postgres ? "prisma/postgres.generated.prisma" : "prisma/schema.prisma",
);
const source = readFileSync("prisma/schema.prisma", "utf8");
const datamodel = postgres
  ? source.replace('"sqlite"', '"postgresql"')
  : source;
if (postgres) writeFileSync(schemaPath, datamodel);
try {
  if (!process.argv.includes("--schema-only")) {
    const generators = await prisma.getGenerators({
      schemaPath,
      skipDownload: true,
      cliCommand: "generate",
      registry: {
        "prisma-client": {
          type: "in-process",
          generator: new PrismaClientTsGenerator(),
        },
      },
    });
    for (const generator of generators) {
      try {
        await generator.generate();
      } finally {
        generator.stop();
      }
    }
  }
  if (postgres) await migratePostgres(url);
  else await setupSqlite(url, schemaPath, datamodel);
  console.log("Database schema ready.");
} finally {
  if (postgres) rmSync(schemaPath, { force: true });
}
// The packaged WASM engine can keep a worker alive after free().
process.exit(0);
