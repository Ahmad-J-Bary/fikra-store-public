import fs from "node:fs";

const input = JSON.parse(fs.readFileSync(0, "utf8"));
const toolInput = input.tool_input ?? input.arguments ?? {};
const command = String(input.command ?? toolInput.command ?? "");
const paths = [toolInput.path, toolInput.file_path, toolInput.target_file, toolInput.filePath]
  .filter(Boolean)
  .map((value) => String(value).replaceAll("\\", "/"));

function isNextRoute(filePath) {
  const normalized = filePath.replaceAll("\\", "/");
  if (!normalized.includes("fikra-store-frontend/src/routes")) return false;
  const base = normalized.split("/").pop() ?? "";
  return (
    base === "page.tsx" ||
    base === "layout.tsx" ||
    base === "page.ts" ||
    base === "layout.ts" ||
    /\[[^\]]+\]/.test(normalized)
  );
}

function commandWritesNextRoute(cmd) {
  if (!/\bfikra-store-frontend[\\/]+src[\\/]+routes\b/.test(cmd) && !/\bsrc[\\/]+routes\b/.test(cmd)) {
    return false;
  }
  const writes =
    />|set-content|out-file|new-item|\bni\b|\bsc\b|add-content|touch\b|copy-item|move-item/i.test(
      cmd,
    );
  if (!writes) return false;
  return /\b(page|layout)\.tsx?\b/.test(cmd) || /\[[^\]]+\]/.test(cmd);
}

const blockedPath = paths.find(isNextRoute);
if (blockedPath || commandWritesNextRoute(command)) {
  process.stdout.write(
    JSON.stringify({
      permission: "deny",
      user_message:
        "Keep TanStack route files. Do not add Next.js page.tsx, layout.tsx, or [id] routes under src/routes.",
      agent_message:
        "The change would add a Next-style route file. Use the existing TanStack files in fikra-store-frontend/src/routes.",
    }),
  );
  process.exit(0);
}

process.stdout.write(JSON.stringify({ permission: "allow" }));
