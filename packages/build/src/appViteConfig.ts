import { defaultClientConditions, type PluginOption } from "vite";
import { type BuildPluginOptions, buildPlugin } from "#adapters/vitePlugin.ts";
import { vitePort } from "#adapters/vitePort.ts";

export interface AppViteOptions extends BuildPluginOptions {
	readonly webPort?: number;
}

export function appViteConfig(
	plugins: PluginOption[],
	conditions: string[] = [],
	proxyPaths: string[] = [],
	{ webPort = 5173, ...build }: AppViteOptions = {},
) {
	const apiPort = vitePort("PORT", 3000);
	return {
		plugins: [...plugins, ...buildPlugin(build)],
		resolve: { conditions: [...conditions, ...defaultClientConditions], tsconfigPaths: true },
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
