import { describe, expect, it } from "vitest";
import { tokenlessPath } from "#tokenlessPath.ts";

const cases = [
	["a webhook execute", "/webhooks/42/secret-token?wait=true", "/webhooks/42/:token"],
	["a webhook's original message", "/webhooks/42/secret-token/messages/@original", "/webhooks/42/:token/messages/@original"],
	["an interaction callback", "/interactions/5/secret-token/callback", "/interactions/5/:token/callback"],
	["a webhook without a token", "/webhooks/42", "/webhooks/42"],
	["a channel message", "/channels/111/messages", "/channels/111/messages"],
] as const;

describe("tokenlessPath", () => {
	for (const [name, path, expected] of cases) {
		it(`labels ${name} without its token`, () => {
			expect(tokenlessPath(path)).toBe(expected);
		});
	}
});
