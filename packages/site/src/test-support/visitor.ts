import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Effect, Layer } from "effect";
import { build } from "esbuild";
import { chromium, type Page } from "playwright";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { pageContent } from "#test/pageContent.tsx";

const devices = {
	computer: { viewport: { height: 900, width: 1440 } },
	phone: { hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } },
	"phone without JavaScript": { hasTouch: true, isMobile: true, javaScriptEnabled: false, viewport: { height: 844, width: 390 } },
};

function pathOf(relative: string) {
	return fileURLToPath(new URL(relative, import.meta.url));
}

async function clientScript() {
	const { outputFiles } = await build({
		bundle: true,
		conditions: ["@shivaedev/source"],
		define: { "process.env.NODE_ENV": '"production"' },
		entryPoints: [pathOf("hydrate.tsx")],
		jsx: "automatic",
		write: false,
	});
	return outputFiles[0]?.text ?? "";
}

export const visitor = storyKit({
	clock: "test",
	*create() {
		const script = yield* Effect.promise(clientScript);
		const css = yield* Effect.promise(() => readFile(pathOf("../../site.css"), "utf8"));
		const files: Readonly<Record<string, readonly [string, string]>> = {
			"/hydrate.js": ["text/javascript", script],
			"/site.css": ["text/css", css],
		};
		const url = yield* loopbackServer(
			createServer((request, response) => {
				const path = request.url ?? "/";
				const [type, body] = files[path] ?? ["text/html", pageContent()];
				response.setHeader("content-type", type);
				response.end(body);
			}),
		);
		const browser = yield* Effect.acquireRelease(
			Effect.promise(() => chromium.launch({ executablePath: chromium.executablePath() })),
			(launched) => Effect.promise(() => launched.close()),
		);
		const shown: { page?: Page } = {};
		return { browser, shown, url };
	},
	inspect: ({ shown }) => ({ address: shown.page?.url() }),
	layer: Layer.empty,
	name: "site visitor",
	stages: [],
	verbs: ({ browser, shown, url }, story) => {
		function onPage<T>(read: (page: Page) => Promise<T>) {
			return Effect.suspend(() => {
				const { page } = shown;
				return page === undefined ? Effect.die("No page is open.\nhelp: Call opens first.") : Effect.promise(() => read(page));
			});
		}
		function box(selector: string) {
			return onPage((page) =>
				page
					.locator(selector)
					.first()
					.evaluate((element) => {
						const { left, right } = element.getBoundingClientRect();
						return { left, right };
					}),
			);
		}
		return {
			opens: (device: keyof typeof devices) => {
				story.tell(`the page opens on a ${device}`);
				return Effect.promise(async () => {
					shown.page = await browser.newPage(devices[device]);
					await shown.page.goto(url);
					if (device !== "phone without JavaScript") {
						await shown.page.waitForFunction(() => document.querySelector("[data-scene=still]") === null);
					}
				});
			},
			picturePlace: () =>
				Effect.map(Effect.all([box("h1"), box("[data-name=picture]")]), ([title, picture]) =>
					picture.left >= title.right ? "beside the words" : "below the title",
				),
			reaches: (title: string) => {
				story.tell(`the visitor scrolls to ${title}`);
				return onPage(async (page) => {
					const scene = page.locator("[data-scene]", { hasText: title });
					await scene.evaluate((element) => element.scrollIntoView({ block: "center" }));
					await scene.and(page.locator("[data-scene=playing]")).waitFor({ timeout: 5000 });
				});
			},
			scenes: () => onPage((page) => page.locator("[data-scene]").evaluateAll((all) => all.map((scene) => scene.getAttribute("data-scene")))),
		};
	},
});
