import { parseClientEnv, parseServerEnv } from "./env.js";

parseServerEnv();
parseClientEnv();

console.info("Environment validation passed.");
