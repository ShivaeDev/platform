import { expect, it } from "vitest";
import { isFine } from "#modules/chalk/server/isFine.ts";
import { rot13 } from "#modules/chalk/server/rot13.ts";

it("refuses links and the worst words, and lets ordinary words that look like them through", () => {
	const words = ["see www.spam.example", "SPAM.shop", rot13("jung n fuvgfubj"), "Dickens ate a grape", "ok.so what", "Node.js"];

	expect(words.filter(isFine)).toStrictEqual(["Dickens ate a grape", "ok.so what", "Node.js"]);
});
