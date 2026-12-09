import { createRequire } from "node:module";
import * as Effect from "effect/Effect";
import { GlobalWindow } from "happy-dom";
import WindowBrowserContext from "happy-dom/lib/window/WindowBrowserContext.js";
import { type Environment, populateGlobal } from "vitest/runtime";

const domEnvironment: Environment = {
	name: "test-story-dom",
	async setup(global: typeof globalThis, { happyDOM = {} }) {
		// Vitest loads environments outside the project's source resolution conditions.
		const load = createRequire(import.meta.url);
		const { documentTransport }: typeof import("#server/adapters/documentTransport.ts") = load("#server/adapters/documentTransport.ts");
		const { installOutbound }: typeof import("#server/adapters/installOutbound.ts") = load("#server/adapters/installOutbound.ts");
		const { installDomTimers }: typeof import("#server/installDomTimers.ts") = load("#server/installDomTimers.ts");
		const native = Object.fromEntries(
			["fetch", "AbortController", "AbortSignal", "Headers", "Request", "Response"].map((name) => [name, Reflect.get(global, name)]),
		);
		const { trackReactRendererMarks }: typeof import("#server/trackReactRendererMarks.ts") = load("#server/trackReactRendererMarks.ts");
		const rendererMarks = trackReactRendererMarks(load("react"));
		const restoreOutbound = await Effect.runPromise(installOutbound({}, true));
		const url = happyDOM.url ?? "http://localhost:3000";
		const win = new GlobalWindow({
			...happyDOM,
			console: global.console,
			settings: { ...happyDOM.settings, disableErrorCapturing: true, handleDisabledFileLoadingAsSuccess: true },
			url,
		});
		win.happyDOM.settings.fetch.interceptor = documentTransport(global.fetch);
		const { keys, originals } = populateGlobal(global, win, { bindFunctions: true });
		const restoreTimers = installDomTimers(global);
		for (const [name, value] of Object.entries(native)) {
			Object.defineProperty(global, name, { configurable: true, value, writable: true });
		}
		Object.defineProperty(global, "window", { configurable: true, value: win, writable: true });
		Object.defineProperty(win.document, "defaultView", { configurable: true, get: () => win });
		async function freshDocument() {
			await win.happyDOM.abort();
			win.happyDOM.setURL(url);
			win.document.open();
			win.document.close();
			new WindowBrowserContext(win).getBrowserContext()?.cookieContainer.clearCookies();
			rendererMarks.clear();
			win.localStorage.clear();
			win.sessionStorage.clear();
		}
		Object.defineProperty(global, Symbol.for("test-story.dom"), { configurable: true, value: freshDocument });
		return {
			async teardown(target) {
				try {
					await win.happyDOM.abort();
					win.close();
				} finally {
					restoreTimers();
					for (const key of keys) {
						Reflect.deleteProperty(target, key);
					}
					for (const [key, descriptor] of originals) {
						Object.defineProperty(target, key, descriptor);
					}
					Reflect.deleteProperty(target, Symbol.for("test-story.dom"));
					restoreOutbound();
					rendererMarks.restore();
				}
			},
		};
	},
	viteEnvironment: "client",
};

export default domEnvironment;
