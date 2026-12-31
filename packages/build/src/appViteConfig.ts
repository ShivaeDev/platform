import { Config, Option } from "effect";
import { defaultClientConditions, type PluginOption } from "vite";
import { networkOrigin } from "@shivaedev/environment/networkOrigin.ts";
import { buildPlugin } from "#adapters/buildPlugin.ts";
import { stylesPlugin } from "#adapters/stylesPlugin.ts";
import { viteSetting } from "#adapters/viteSetting.ts";
import { LIBRARIES_LIMIT } from "#librariesLimit.ts";
import { sourceConditions } from "#sourceConditions.ts";

export interface AppViteOptions {
	readonly webPort?: number;
}

export function appViteConfig(plugins: PluginOption[], { webPort = 5173 }: AppViteOptions = {}) {
	const apiPort = viteSetting(Config.Int("PORT").pipe(Config.withDefault(3000)));
	const network = Option.getOrUndefined(viteSetting(networkOrigin));
	// The app believes these from its proxy, so they replace whatever the browser sent under the same names.
	const headers = network === undefined ? {} : { "x-forwarded-host": network.host, "x-forwarded-proto": "http" };
	return {
		build: { chunkSizeWarningLimit: LIBRARIES_LIMIT },
		environments: {
			client: {
				build: {
					rolldownOptions: { output: { codeSplitting: { groups: [{ name: "libraries", tags: ["$initial" as const], test: /node_modules/u }] } } },
				},
			},
		},
		plugins: [stylesPlugin(), ...plugins, ...buildPlugin()],
		resolve: { conditions: [...sourceConditions, ...defaultClientConditions] },
		server: {
			// A plugin may not load any module, not only a file, from outside the allowed paths.
			fs: { strict: "extended" as const },
			host: network?.hostname ?? "127.0.0.1",
			port: webPort,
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
