import { Effect } from "effect";
import type { Browser, BrowserContext, BrowserContextOptions } from "playwright";
import { attempt } from "#adapters/attempt.ts";
import { compare } from "#adapters/compare.ts";
import { pageAdapter } from "#adapters/page.ts";
import type { BrowserSession } from "#Browser.ts";
import type { Look } from "#Look.ts";

const PHONE_WIDTH = 640;

async function newContext(browser: Browser, cookies: BrowserContextOptions, look: Look | undefined) {
	if (look === undefined) {
		return browser.newContext(cookies);
	}
	const { now, size, theme } = look;
	const phone = size.width < PHONE_WIDTH;
	const context = await browser.newContext({
		...cookies,
		colorScheme: theme,
		deviceScaleFactor: 2,
		hasTouch: phone,
		isMobile: phone,
		reducedMotion: "reduce",
		viewport: { height: size.height, width: size.width },
	});
	// A comparison shows the pages the time of the earlier run, so "2 minutes ago" is not a change.
	await context.clock.setFixedTime(now);
	// The choice that @shivaedev/client saves; it wins over an app that is dark unless told otherwise.
	await context.addInitScript((choice) => localStorage.setItem("theme", choice), theme);
	return context;
}

export function sessionAdapter(browser: Browser): BrowserSession {
	let cookies: { storageState?: Awaited<ReturnType<BrowserContext["storageState"]>> } = {};
	return {
		compare: (earlier, now) => attempt(() => compare(browser, earlier, now)),
		newPage: (look) =>
			attempt(async () => {
				const context = await newContext(browser, cookies, look);
				return context.newPage();
			}).pipe(Effect.map(pageAdapter)),
		reach: (url) =>
			attempt(async () => {
				const context = await browser.newContext();
				await context.request.get(url, { headers: { accept: "text/html" } });
				await context.close();
			}),
		signIn: (url, email, password) =>
			attempt(async () => {
				const context = await browser.newContext();
				const response = await context.request.post(url, { data: { email, password }, headers: { origin: new URL(url).origin } });
				if (!response.ok()) {
					throw new Error(
						`Sign-in as ${email} returned HTTP ${response.status()}. Did you seed the app, and is its password in BROWSER_CHECK_PASSWORD?`,
					);
				}
				cookies = { storageState: await context.storageState() };
				await context.close();
			}),
	};
}
