import "dotenv/config";
import * as readline from "node:readline";
import { isAllowedSettingKey, setSiteSetting } from "../src/lib/settings";

async function readSecret(promptText: string): Promise<string> {
  if (!process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks).toString("utf8").trim();
  }

  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    process.stdout.write(promptText);
    const stdin = process.stdin;
    const onData = (char: Buffer) => {
      const str = char.toString("utf8");
      if (str === "\n" || str === "\r" || str === "\u0004") {
        stdin.removeListener("data", onData);
      } else {
        process.stdout.write("\x1B[2K\x1B[0G" + promptText);
      }
    };
    stdin.on("data", onData);
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

async function main() {
  const key = process.argv[2] || "GOOGLE_MAPS_API_KEY";
  if (!isAllowedSettingKey(key)) {
    console.error(`Disallowed setting key: ${key}`);
    process.exit(1);
  }
  const value = await readSecret(`Enter value for ${key} (hidden): `);
  if (!value) {
    console.error("Empty value; nothing saved.");
    process.exit(1);
  }
  await setSiteSetting(key, value);
  console.log(`Saved ${key} encrypted to SiteSetting.`);
}

main().catch((err) => {
  console.error("Failed to save setting:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
