import fs from "node:fs";

const input = JSON.parse(fs.readFileSync(0, "utf8"));
const command = String(input.command ?? "");

const stagesEnv =
  /\bgit\s+add\b/.test(command) && /(^|[\s"'\\/])\.env(\s|$|["'])/.test(command);
const commitsEnv = /\bgit\s+commit\b/.test(command) && /\.env\b/.test(command);

if (stagesEnv || commitsEnv) {
  process.stdout.write(
    JSON.stringify({
      permission: "deny",
      user_message: "Do not stage or commit .env. Only .env.example belongs in git.",
      agent_message: "The command would put .env into git. Leave .env untracked.",
    }),
  );
  process.exit(0);
}

process.stdout.write(JSON.stringify({ permission: "allow" }));
