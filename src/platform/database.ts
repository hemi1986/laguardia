import { drizzle, type NodePgDatabase, type NodePgQueryResultHKT } from "drizzle-orm/node-postgres";
import type { PgDatabase } from "drizzle-orm/pg-core";
import { Pool } from "pg";

/** A database handle or an open transaction – what persistence functions of the modules accept. */
export type Database = PgDatabase<NodePgQueryResultHKT>;

let db: NodePgDatabase | undefined;

/** One pool per server process (ADR 0021); DATABASE_URL comes from the environment of the dev server or container. */
export function database(): NodePgDatabase {
  if (!db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    const pool = new Pool({ connectionString, max: 5 });
    // An idle connection the database closes (a restart of the database container during a long AI run, ST-112) must
    // not crash the process – the pool drops it and opens a new one on the next query.
    pool.on("error", (error) => console.error("database pool:", error.message));
    db = drizzle(pool);
  }
  return db;
}
