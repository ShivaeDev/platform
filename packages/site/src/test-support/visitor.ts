import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Effect, Layer } from "effect";
import { chromium, type Page } from "playwright";
import { loopbackServer } from "@shivaedev/test-story/server/adapters/loopback.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { pageContent } from "#test/pageContent.tsx";

const devices = {
	computer: { viewport: { height: 900, width: 1440 } },
	phone: { hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } },
	tablet: { hasTouch: true, isMobile: true, viewport: { height: 820, width: 1180 } },
};

const stylesheet = fileURLToPath(new URL("../../site.css", import.meta.url));

export const visitor = storyKit({
	clock: "test",
	*create() {
		const url = yield* loopbackServer(
			createServer(async (request, response) => {
				const css = request.url === "/site.css";
				response.setHeader("content-type", css ? "text/css" : "text/html");
				response.end(css ? await readFile(stylesheet) : pageContent(request.url ?? "/"));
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
						const { left, right, top, width } = element.getBoundingClientRect();
						return { left, right, top, width };
					}),
			);
		}
		return {
			appArea: () => Effect.map(box("[data-name=notes]"), ({ left, width }) => ({ left, width })),
			clicks: (label: string) => {
				story.tell(`a click on ${label}`);
				return onPage((page) => page.getByText(label).click({ timeout: 5000 }));
			},
			openPath: () => onPage(async (page) => new URL(page.url()).pathname),
			opens: (path: string, device: keyof typeof devices) => {
				story.tell(`${path} opens on a ${device}`);
				return Effect.promise(async () => {
					shown.page = await browser.newPage(devices[device]);
					await shown.page.goto(new URL(path, url).href);
				});
			},
			picturePlace: () =>
				Effect.map(Effect.all([box("h1"), box("[data-name=picture]")]), ([title, picture]) =>
					picture.left >= title.right ? "beside the words" : "below the title",
				),
			pointsPlace: () =>
				Effect.map(Effect.all([box("li:first-child"), box("li:last-child")]), ([first, last]) => (first.top === last.top ? "one row" : "one list")),
			resizesTo: (width: number) => {
				story.tell(`the window becomes ${width} px wide`);
				return onPage((page) => page.setViewportSize({ height: 900, width }));
			},
			scrolled: () => onPage((page) => page.evaluate(() => window.scrollY)),
			turnsWheel: (x: number) => {
				story.tell(`the wheel turns at ${x} px from the left`);
				return onPage(async (page) => {
					await page.mouse.move(x, 450);
					await page.mouse.wheel(0, 600);
					await page.waitForFunction(() => window.scrollY === 600);
				});
			},
		};
	},
});
