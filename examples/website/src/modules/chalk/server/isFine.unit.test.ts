import { expect, it } from "vitest";
import { isFine } from "#modules/chalk/server/isFine.ts";

it("refuses links and the worst words, and lets ordinary words that look like them through", () => {
	const words = ["see www.spam.example", "SPAM.shop", "what a shitshow", "Dickens ate a grape", "ok.so what", "Node.js"];

	expect(words.filter(isFine)).toStrictEqual(["Dickens ate a grape", "ok.so what", "Node.js"]);
});
