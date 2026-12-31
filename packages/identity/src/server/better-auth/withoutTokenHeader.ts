import type { BetterAuthPlugin } from "better-auth";

// The jwt plugin signs a token into a header of every session check, also for each request to the app's own server, and nothing reads it.
// Agents get theirs from the OAuth addresses.
export function withoutTokenHeader(plugin: BetterAuthPlugin): BetterAuthPlugin {
	return plugin.id === "jwt" ? { ...plugin, hooks: {} } : plugin;
}
