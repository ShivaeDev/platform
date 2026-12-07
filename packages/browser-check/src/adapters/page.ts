import { Effect } from "effect";
import type { Page } from "playwright";
import { attempt } from "#adapters/attempt.ts";
import { watchSocket } from "#adapters/watchSocket.ts";
import type { BrowserPage } from "#BrowserPage.ts";

export function pageAdapter(page: Page): BrowserPage {
	page.setDefaultTimeout(5000);
	const uncaught: string[] = [];
	page.on("pageerror", (error) => uncaught.push(error.message));
	return {
		checkText: (text) => attempt(() => page.getByText(text, { exact: false }).filter({ visible: true }).first().waitFor({ state: "visible" })),
		screenshot: (path) =>
			attempt(async () => {
				await page.screenshot({ fullPage: true, path });
			}),
		uncaughtErrors: Effect.sync(() => [...uncaught]),
		visit: (url) =>
			attempt(async () => {
				const response = await page.goto(url);
				if (response === null || !response.ok()) {
					throw new Error(`Page ${url} returned HTTP ${response?.status() ?? "no response"}.`);
				}
			}),
		watchSocket: (url) => watchSocket(page, url),
	};
}
