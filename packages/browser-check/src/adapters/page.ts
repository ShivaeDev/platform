import { Effect } from "effect";
import type { Page } from "playwright";
import { attempt } from "#adapters/attempt.ts";
import { BrowserCheckError } from "#BrowserCheckError.ts";
import type { BrowserPage } from "#BrowserPage.ts";

const PATIENCE = { timeout: 5000 };

const STILL_LOADING = '#root:empty, #boot-outline, .kit-loading, [aria-busy="true"]';

const PICTURE = { animations: "disabled", caret: "hide" } as const;

async function photograph(page: Page) {
	await page.waitForFunction((loading) => document.querySelector(loading) === null, STILL_LOADING, PATIENCE).catch(() => undefined);
	return page.screenshot(PICTURE);
}

// The page has loaded when two pictures in a row are the same. One that never comes to rest is photographed as it is.
const atRest = Effect.fn("BrowserPage.atRest")(function* (page: Page) {
	let last = yield* attempt(() => photograph(page));
	for (let tries = 0; tries < 10; tries += 1) {
		yield* Effect.sleep("500 millis");
		const next = yield* attempt(() => photograph(page));
		if (next.equals(last)) {
			break;
		}
		last = next;
	}
	return last;
});

// In a window as tall as the page, every image loads and a bar at the bottom does not cover the middle of the picture.
const wholePage = Effect.fn("BrowserPage.wholePage")(function* (page: Page) {
	const first = yield* atRest(page);
	const size = page.viewportSize();
	const height = yield* attempt(() => page.evaluate(() => document.documentElement.scrollHeight));
	if (size === null || height <= size.height) {
		return first;
	}
	yield* attempt(() => page.setViewportSize({ height, width: size.width }));
	const picture = yield* atRest(page);
	yield* attempt(() => page.setViewportSize(size));
	return picture;
});

export function pageAdapter(page: Page): BrowserPage {
	page.setDefaultTimeout(PATIENCE.timeout);
	const uncaught: string[] = [];
	page.on("pageerror", (error) => uncaught.push(error.message));
	return {
		checkText: (text) =>
			attempt(() => page.getByText(text, { exact: false }).filter({ visible: true }).first().waitFor({ state: "visible" })).pipe(
				Effect.mapError(() => new BrowserCheckError({ message: `Page ${page.url()} does not show the text ${JSON.stringify(text)}.` })),
			),
		scrollToEnd: attempt(() =>
			page.evaluate(() => {
				window.scrollTo({ behavior: "instant", top: document.documentElement.scrollHeight });
				return window.scrollY > 0;
			}),
		),
		uncaughtErrors: Effect.sync(() => uncaught.splice(0)),
		visit: (url) =>
			attempt(async () => {
				const response = await page.goto(url);
				if (response === null || !response.ok()) {
					throw new Error(`Page ${url} returned HTTP ${response?.status() ?? "no response"}.`);
				}
			}),
		wholePage: wholePage(page),
		window: atRest(page),
	};
}
