import { createRequire } from "node:module";
import { join } from "node:path";
import process from "node:process";
import { setTimeout as pause } from "node:timers/promises";
import type { BrowserContextOptions, BrowserType, ElementHandle } from "playwright";
import type { Driver } from "./Driver.ts";
import { heardParts, labelled, named, picked, ready, state } from "./readouts.ts";

const require = createRequire(join(import.meta.dirname, "../../..", process.argv[4] ?? "packages/browser-check", "package.json"));
const SETTLES = 700;

export async function playwright(name: string, folder: string, url: string) {
	const { [name]: type }: Record<string, BrowserType> = require("playwright");
	if (type === undefined) {
		throw new Error(`No browser ${name}`);
	}
	const browser = await type.launch();
	async function page(label: string, phone: boolean, say: (line: string) => void, look: BrowserContextOptions) {
		const context = await browser.newContext({
			hasTouch: phone,
			...(phone && name !== "firefox" && { isMobile: true }),
			locale: "en-US",
			timezoneId: "America/New_York",
			viewport: phone ? { height: 750, width: 390 } : { height: 900, width: 1440 },
			...look,
		});
		const tab = await context.newPage();
		tab.setDefaultTimeout(8000);
		tab.on("pageerror", (error) => say(`PAGE ERROR ${error.message}`));
		tab.on("console", (message) => {
			if (message.type() === "error" && !/404|WebSocket/u.test(message.text())) {
				say(`CONSOLE ${message.text().slice(0, 300)}`);
			}
		});
		// Where the finger lands decides, as it does for a person, and not which element was meant.
		async function press(element: ElementHandle<HTMLElement> | null, words: string) {
			const box = await element?.boundingBox();
			if (!box) {
				throw new Error(`Nothing to press: ${words}`);
			}
			const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
			await (phone ? tab.touchscreen.tap(x, y) : tab.mouse.click(x, y));
			await pause(SETTLES);
		}
		const driver: Driver = {
			drag: async ([x, y], [toX, toY]) => {
				await tab.mouse.move(x, y);
				await tab.mouse.down();
				await tab.mouse.move(toX, toY, { steps: 12 });
				await tab.mouse.up();
				await pause(SETTLES);
			},
			fill: async (words, value) => {
				const box = (await tab.evaluateHandle(labelled, words)).asElement();
				if (box === null) {
					throw new Error(`No field ${words}`);
				}
				await ((await box.evaluate((each) => each?.tagName)) === "SELECT" ? box.selectOption({ label: value }) : box.fill(value));
				await pause(100);
			},
			heard: async () => {
				if (name !== "chromium") {
					return [];
				}
				const session = await context.newCDPSession(tab);
				const count = await tab.evaluate<number>(`${heardParts}.length`);
				return await Promise.all(
					Array.from({ length: count }, async (_, at) => {
						const { result } = await session.send("Runtime.evaluate", { expression: `${heardParts}[${at}]` });
						const { nodes } = await session.send("Accessibility.getPartialAXTree", {
							fetchRelatives: false,
							...(result.objectId !== undefined && { objectId: result.objectId }),
						});
						return `${nodes[0]?.role?.value}: ${nodes[0]?.name?.value}`;
					}),
				);
			},
			key: async (...keys) => {
				for (const key of keys) {
					await tab.keyboard.press(key);
					await pause(150);
				}
			},
			note: async (what, extra) => say(`${what}: ${JSON.stringify(await tab.evaluate(state))} ${extra === undefined ? "" : JSON.stringify(extra)}`),
			open: async (address) => {
				await tab.goto(`${url}/${address}`);
				await tab.waitForFunction(ready);
				await pause(SETTLES);
			},
			phone,
			press: async (words, place = 0) => press((await tab.evaluateHandle(named, [words, place] as const)).asElement(), words),
			pressAt: async (selector) => press((await tab.evaluateHandle(picked, selector)).asElement(), selector),
			read: (readout) => tab.evaluate(readout),
			shot: async (shot) => {
				await tab.screenshot({ path: join(folder, `${shot}-${label}.png`) });
			},
		};
		return {
			close: () => context.close(),
			driver,
			whole: async (shot: string) => tab.screenshot({ fullPage: !shot.startsWith("chat"), path: join(folder, `${shot}-${label}.png`) }),
		};
	}
	return { close: () => browser.close(), page, version: browser.version() };
}
