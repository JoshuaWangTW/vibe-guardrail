import chokidar from "chokidar";

export function watchProject(projectPath: string, onSettledChange: () => void, debounceMs = 800) {
  let timer: NodeJS.Timeout | null = null;
  const watcher = chokidar.watch(projectPath, {
    ignored: /(^|[/\\])(\.git|node_modules|dist|build|\.next)([/\\]|$)/,
    ignoreInitial: true
  });
  watcher.on("all", () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(onSettledChange, debounceMs);
  });
  return () => watcher.close();
}
