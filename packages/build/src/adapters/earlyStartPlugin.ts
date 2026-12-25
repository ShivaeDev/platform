import type { Plugin, ResolvedConfig } from "vite";
import { headScript } from "#adapters/headScript.ts";

const START_EARLY = 'import { startEarly } from "@shivaedev/react/client/adapters/earlySession.ts";\nstartEarly();\n';
const SIGNS_PEOPLE_IN = /\/react\/(?:dist|src)\/client\/adapters\/earlySession\.[jt]s$/u;

// An installed app's page has another origin than its host and no session cookie, so only a website starts early.
export function earlyStartPlugin(): Plugin {
	let config: ResolvedConfig | undefined;
	return {
		apply: "build",
		configResolved(resolved) {
			config = resolved;
		},
		name: "shivaedev:build-early-start",
		async transformIndexHtml(_html, { bundle = {} }) {
			const signsPeopleIn = Object.values(bundle).some((each) => each.type === "chunk" && each.moduleIds.some((id) => SIGNS_PEOPLE_IN.test(id)));
			if (config === undefined || config.mode === "native" || !signsPeopleIn) {
				return;
			}
			return [{ children: await headScript(config, "virtual:shivaedev-early-start", START_EARLY), injectTo: "head-prepend", tag: "script" }];
		},
	};
}
