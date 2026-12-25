import type { BetterAuthPlugin } from "better-auth";
import { Predicate } from "effect";

// An app declares its auth once, for its migrations and its server. Only the mount knows the address it is served from, and the tables are the same for every address.
export interface ServedPlugin<TPlugin extends BetterAuthPlugin = BetterAuthPlugin> {
	readonly servedFrom: (origin: string) => TPlugin;
}

function isServedPlugin(plugin: BetterAuthPlugin): plugin is BetterAuthPlugin & ServedPlugin {
	return Predicate.hasProperty(plugin, "servedFrom");
}

export function pluginsServedFrom(origin: string, plugins: readonly BetterAuthPlugin[] = []) {
	return plugins.map((plugin) => (isServedPlugin(plugin) ? plugin.servedFrom(origin) : plugin));
}
