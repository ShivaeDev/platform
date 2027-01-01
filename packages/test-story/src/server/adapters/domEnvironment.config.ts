import { createRequire } from "node:module";
import * as Effect from "effect/Effect";
import { GlobalWindow } from "happy-dom";
import WindowBrowserContext from "happy-dom/lib/window/WindowBrowserContext.js";
import type * as React from "react";
import { type Environment, populateGlobal } from "vitest/runtime";

function optionalReact(load: NodeJS.Require): typeof React | undefined {
	try {
		load.resolve("react");
	} catch {
		return undefined;
	}
	const react: typeof React = load("react");
	if (!("_currentValue" in react.createContext(undefined))) {
		throw new Error(
			`React ${react.version} has no _currentValue on a context, so test-story cannot reset contexts between stories.\nhelp: test-story reads React's context fields; update trackReactContexts for this React release.`,
		);
	}
	return react;
}

const PHONE = { height: 844, width: 390 };

const domEnvironment: Environment = {
	name: "test-story-dom",
	async setup(global: typeof globalThis, { happyDOM = {} }) {
		// Vitest loads environments outside the project's source resolution conditions.
		const load = createRequire(import.meta.url);
		const { documentTransport }: typeof import("#server/adapters/documentTransport.ts") = load("#server/adapters/documentTransport.ts");
		const { installOutbound }: typeof import("#server/adapters/installOutbound.ts") = load("#server/adapters/installOutbound.ts");
		const { installDomTimers }: typeof import("#server/installDomTimers.ts") = load("#server/installDomTimers.ts");
		const { quickerHappyDom }: typeof import("#server/adapters/quickerHappyDom.ts") = load("#server/adapters/quickerHappyDom.ts");
		quickerHappyDom();
		const native = Object.fromEntries(
			["fetch", "AbortController", "AbortSignal", "Headers", "Request", "Response"].map((name) => [name, Reflect.get(global, name)]),
		);
		const { trackReactContexts }: typeof import("#server/trackReactContexts.ts") = load("#server/trackReactContexts.ts");
		const react = optionalReact(load);
		const contexts = react === undefined ? undefined : trackReactContexts(react);
		const restoreOutbound = await Effect.runPromise(installOutbound({}));
		const url = happyDOM.url ?? "http://localhost:3000";
		const size = { ...PHONE, ...happyDOM };
		const win = new GlobalWindow({
			...size,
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
			win.happyDOM.setViewport({ height: size.height, width: size.width });
			// A size that a story assigned hides the viewport until it is null again.
			Object.assign(win, { innerHeight: null, innerWidth: null });
			win.document.open();
			win.document.close();
			new WindowBrowserContext(win).getBrowserContext()?.cookieContainer.clearCookies();
			contexts?.reset();
			win.localStorage.clear();
			win.sessionStorage.clear();
		}
		Object.defineProperty(global, Symbol.for("test-story.dom"), { configurable: true, value: freshDocument });
		if (contexts !== undefined) {
			Object.defineProperty(global, Symbol.for("test-story.react-contexts"), { configurable: true, value: contexts.reset });
		}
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
					Reflect.deleteProperty(target, Symbol.for("test-story.react-contexts"));
					restoreOutbound();
					contexts?.restore();
				}
			},
		};
	},
	viteEnvironment: "client",
};

export default domEnvironment;
