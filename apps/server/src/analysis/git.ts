import { readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { spawnText } from "./runner";

const ignoredDirs = new Set([".git", "node_modules", "dist", "build", ".next"]);

export async function getChangedFiles(projectPath: string): Promise<string[]> {
  const diff = await spawnText("git", ["-C", projectPath, "diff", "--name-only", "--relative", "HEAD"], projectPath);
  if (diff.ok && diff.stdout.trim()) return uniqueLines(diff.stdout);

  const status = await spawnText(
    "git",
    ["-C", projectPath, "ls-files", "--modified", "--others", "--exclude-standard"],
    projectPath
  );
  if (status.ok && status.stdout.trim()) return uniqueLines(status.stdout);

  return walkFiles(projectPath);
}

async function walkFiles(root: string, dir = root): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      if (entry.isDirectory()) {
        if (ignoredDirs.has(entry.name)) return [];
        return walkFiles(root, join(dir, entry.name));
      }
      if (!entry.isFile() || !extname(entry.name)) return [];
      return [relative(root, join(dir, entry.name)).replaceAll("\\", "/")];
    })
  );
  return files.flat();
}

function uniqueLines(text: string): string[] {
  return [...new Set(text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
}
