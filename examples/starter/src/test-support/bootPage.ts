import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Effect } from "effect";
import { act } from "react";
import { vi } from "vitest";
import { inServerRender } from "@shivaedev/test-story/server/domDocument.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { themeStorage } from "#client/adapters/themeStorage.ts";
import { prerender } from "#client/prerender.ts";
import { startApp } from "#client/startApp.tsx";
import { appAuth } from "#test-support/appAuth.ts";

function rootElement() {
	const root = document.getElementById("root");
	if (root === null) {
		throw new Error("The page has no #root; load the page first");
	}
	return root;
}

function inNodeLikeTheBuild<A, E>(effect: Effect.Effect<A, E>) {
	const descriptor = Object.getOwnPropertyDescriptor(globalThis, "document");
	return Effect.acquireUseRelease(
		Effect.sync(() => Reflect.deleteProperty(globalThis, "document")),
		() => effect,
		() =>
			Effect.sync(() => {
				if (descriptor !== undefined) {
					Object.defineProperty(globalThis, "document", descriptor);
				}
			}),
	);
}

export const bootPage = storyKit({
	*create() {
		// happy-dom replaces the global URL, so the page's path is joined instead of resolved as a file URL.
		const html = yield* Effect.promise(() => readFile(join(import.meta.dirname, "../../index.html"), "utf8"));
		const system = { dark: false };
		yield* Effect.acquireRelease(
			Effect.sync(() => {
				Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
				const original = globalThis.matchMedia;
				const media = vi.spyOn(globalThis, "matchMedia").mockImplementation((query) => {
					const list = original(query);
					Object.defineProperty(list, "matches", { get: () => system.dark });
					return list;
				});
				const marks = [...document.documentElement.attributes].map(({ name, value }) => [name, value] as const);
				return { body: document.body.innerHTML, href: location.href, marks, media, saved: localStorage.getItem("theme") };
			}),
			({ body, href, marks, media, saved }) =>
				Effect.sync(() => {
					media.mockRestore();
					for (const name of document.documentElement.getAttributeNames()) {
						document.documentElement.removeAttribute(name);
					}
					for (const [name, value] of marks) {
						document.documentElement.setAttribute(name, value);
					}
					document.body.innerHTML = body;
					history.replaceState(null, "", href);
					if (saved === null) {
						localStorage.removeItem("theme");
					} else {
						localStorage.setItem("theme", saved);
					}
				}),
		);
		const heading: { element?: Element | null } = {};
		return { heading, html, sessionHeld: { value: false }, system };
	},
	name: "boot page",
	stages: ["browser"],
	verbs: (engine, { tell }) => ({
		bundleRuns: () =>
			Effect.gen(function* () {
				tell("the bundle runs and starts the app in the page's root");
				const auth = appAuth({ baseUrl: location.origin, sessionHeld: engine.sessionHeld.value }).auth;
				yield* Effect.acquireRelease(
					Effect.promise(() => act(() => startApp(rootElement(), auth))),
					(root) => Effect.sync(() => act(() => root.unmount())),
				);
			}),
		documentMarks: () => Effect.sync(() => [...document.documentElement.attributes].map(({ name, value }) => `${name}="${value}"`)),
		headingKept: () =>
			Effect.sync(() => {
				const heading = rootElement().querySelector("h1");
				return heading !== null && heading === engine.heading.element ? "kept" : "replaced";
			}),
		outline: () => Effect.sync(() => (rootElement().querySelector("#boot-outline") === null ? "gone" : "shown")),
		pageLoads: () =>
			Effect.sync(() => {
				tell("the browser parses the page and runs its inline scripts, before the bundle arrives");
				const page = new DOMParser().parseFromString(engine.html, "text/html");
				for (const name of document.documentElement.getAttributeNames()) {
					document.documentElement.removeAttribute(name);
				}
				for (const { name, value } of page.documentElement.attributes) {
					document.documentElement.setAttribute(name, value);
				}
				document.body.innerHTML = page.getElementById("root")?.outerHTML ?? "";
				for (const script of page.querySelectorAll("script:not([src])")) {
					new Function(script.textContent)();
				}
			}),
		prerenderedPageLoads: (path: string) =>
			Effect.gen(function* () {
				tell(`the browser loads the page the build prerendered for ${path}, before the bundle arrives`);
				const page = (yield* inServerRender(inNodeLikeTheBuild(prerender))).find((candidate) => candidate.path === path);
				if (page === undefined) {
					return yield* Effect.die(new Error(`The build prerenders no page at ${path}`));
				}
				history.replaceState(null, "", path);
				document.body.innerHTML = `<div id="root" data-prerendered>${page.body}</div>`;
				engine.heading.element = rootElement().querySelector("h1");
			}),
		themeControl: () => Effect.sync(() => (rootElement().querySelector("select") === null ? "missing" : "shown")),
	}),
});

export function savedChoice(theme: string) {
	return bootPage.trait("browser", `an earlier visit saved ${theme} through the app's theme storage`, () =>
		Effect.sync(() => themeStorage.write(theme)),
	);
}

export function systemPrefers(scheme: "light" | "dark") {
	return bootPage.trait("browser", `the system prefers ${scheme}`, (engine) =>
		Effect.sync(() => {
			engine.system.dark = scheme === "dark";
		}),
	);
}

export const storageBlocked = bootPage.trait("browser", "reaching browser storage throws", () =>
	Effect.acquireRelease(
		Effect.sync(() =>
			vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
				throw new DOMException("Storage blocked", "SecurityError");
			}),
		),
		(spy) => Effect.sync(() => spy.mockRestore()),
	).pipe(Effect.asVoid),
);

export const sessionCheckRunning = bootPage.trait("browser", "the session check has not answered yet", (engine) =>
	Effect.sync(() => {
		engine.sessionHeld.value = true;
	}),
);
