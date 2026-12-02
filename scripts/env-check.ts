import { config } from "dotenv";
import { checkEnv, parseKeyList } from "../lib/env";

config({ path: ".env", quiet: true });
config({ path: ".env.local", quiet: true });

const report = checkEnv(process.env);
const groqKeys = parseKeyList(process.env.GROQ_API_KEYS).length;

process.stdout.write(`Present: ${report.present.join(", ")}\n`);
process.stdout.write(`Groq keys in pool: ${groqKeys}\n`);
if (report.ok) {
  process.stdout.write("Env OK\n");
} else {
  process.stdout.write(`Missing or invalid: ${report.missing.join(", ")}\n`);
  process.exit(1);
}
