import type { BetterAuthOptions, BetterAuthPlugin } from "better-auth";

// Better Auth runs the hooks of plugins in the order of the plugins. Each sees what the ones before it changed, and a refusal stops the rest.
export function databaseHooksPlugin(name: string, databaseHooks: BetterAuthOptions["databaseHooks"] = {}) {
	return { id: `identity-${name}`, init: () => ({ options: { databaseHooks } }) } satisfies BetterAuthPlugin;
}
