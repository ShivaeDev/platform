import type { TestUserConfig } from "vitest/config";

// Such files test what runs on Node, so Node loads their TypeScript itself, as it does in the app, and Vite transforms nothing.
export const loadedByNode: TestUserConfig = {
	// This package runs from its TypeScript files only in its own repository, where every other package has to come from source too.
	execArgv: import.meta.url.endsWith(".ts") ? ["--conditions=@shivaedev/source"] : [],
	experimental: { viteModuleRunner: false },
};
