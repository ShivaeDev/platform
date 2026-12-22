import { enableCompileCache } from "node:module";
import process from "node:process";

// Node keeps the compiled code of what loads after this call, so the next start is faster. What the entry point itself imports is not kept.
export function cachedStart(load: () => Promise<{ readonly start: (args: readonly string[]) => void }>): void {
	enableCompileCache();
	void load().then(({ start }) => start(process.argv.slice(2)));
}
