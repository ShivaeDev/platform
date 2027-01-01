import { Config, Option } from "effect";
import { defaultClientConditions, type PluginOption } from "vite";
import { developmentOrigin } from "@shivaedev/environment/developmentOrigin.ts";
import { networkOrigin } from "@shivaedev/environment/networkOrigin.ts";
import { buildPlugin } from "#adapters/buildPlugin.ts";
import { stylesPlugin } from "#adapters/stylesPlugin.ts";
import { viteSetting } from "#adapters/viteSetting.ts";
import { LIBRARIES_LIMIT } from "#librariesLimit.ts";
import { scriptGroups } from "#scriptGroups.ts";
import { sourceConditions } from "#sourceConditions.ts";

export function appViteConfig(plugins: PluginOption[]) {
	const apiPort = viteSetting(Config.Int("PORT").pipe(Config.withDefault(3000)));
	const network = Option.getOrUndefined(viteSetting(networkOrigin));
	// The app believes these from its proxy, so they replace whatever the browser sent under the same names.
	const headers = network === undefined ? {} : { "x-forwarded-host": network.host, "x-forwarded-proto": "http" };
	return {
		build: { chunkSizeWarningLimit: LIBRARIES_LIMIT },
		environments: {
			client: {
				build: {
					rolldownOptions: { output: { codeSplitting: { groups: scriptGroups } } },
				},
			},
		},
		plugins: [stylesPlugin(), ...plugins, ...buildPlugin()],
		resolve: { conditions: [...sourceConditions, ...defaultClientConditions] },
		server: {
			// A plugin may not load any module, not only a file, from outside the allowed paths.
			fs: { strict: "extended" as const },
			host: network?.hostname ?? "127.0.0.1",
			port: Number(new URL(viteSetting(developmentOrigin)).port),
			proxy: Object.fromEntries(
				["/.well-known", "/_platform", "/api/", "/calendar/callback", "/mcp", "/push/answer", "/rpc"].map((path) => [
					path,
					{ changeOrigin: false, headers, target: `http://127.0.0.1:${apiPort}`, ws: path === "/rpc" },
				]),
			),
			strictPort: true,
		},
	};
}
