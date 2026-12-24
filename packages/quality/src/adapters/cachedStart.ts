import { enableCompileCache } from "node:module";

// Node keeps the compiled code of what loads after this call, so the next start is faster. What the entry point itself imports is not kept.
export function cachedStart(load: () => Promise<{ readonly main: () => void }>): void {
	enableCompileCache();
	void load().then(({ main }) => main());
}
