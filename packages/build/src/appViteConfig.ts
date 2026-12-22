import { defaultClientConditions, type PluginOption } from "vite";
import { buildPlugin } from "#adapters/buildPlugin.ts";
import { stylesPlugin } from "#adapters/stylesPlugin.ts";
import { vitePort } from "#adapters/vitePort.ts";

export interface AppViteOptions {
	readonly webPort?: number;
}

export function appViteConfig(
	plugins: PluginOption[],
	conditions: string[] = [],
	proxyPaths: string[] = [],
	{ webPort = 5173 }: AppViteOptions = {},
) {
	const apiPort = vitePort("PORT", 3000);
	return {
		plugins: [stylesPlugin(), ...plugins, ...buildPlugin()],
		resolve: { conditions: [...conditions, ...defaultClientConditions] },
		server: {
			// A plugin may not load any module, not only a file, from outside the allowed paths.
			fs: { strict: "extended" as const },
			host: "127.0.0.1",
			port: webPort,
			proxy: Object.fromEntries(
				["/_platform", "/api/auth", "/rpc", ...proxyPaths].map((path) => [
					path,
					{ changeOrigin: false, target: `http://127.0.0.1:${apiPort}`, ws: path === "/rpc" },
				]),
			),
			strictPort: true,
		},
	};
}
