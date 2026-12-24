import { Cause } from "effect";
import { expect, it } from "vitest";
import { seenError } from "#seenError.ts";

const at = new Date("2026-01-01T00:00:00Z");

function lineOf(message: string, error: unknown, annotations: Readonly<Record<string, unknown>> = {}) {
	return seenError({ annotations, cause: Cause.fail(error), date: at, message: [message] });
}

it("numbers, uuids and hashes make no kind of their own, and the text keeps them", () => {
	const first = lineOf("Order 17 of 0190a6f0-3c7e-7b1a-9f2e-0123456789ab failed at deadbeef", new Error("a"));
	expect(first.what).toBe("Order 17 of 0190a6f0-3c7e-7b1a-9f2e-0123456789ab failed at deadbeef");
	expect(first.kind).toBe(lineOf("Order 4 of 0190a6f0-3c7e-7b1a-9f2e-ba9876543210 failed at c0ffee00", new Error("b")).kind);
	expect(first.kind).not.toBe(lineOf("Order 17 was lost", new Error("a")).kind);
	expect(first.kind).not.toBe(lineOf("Order 17 of # failed at #", new TypeError("a")).kind);
});

it("a signed-in person's browser errors differ by their page and message, a stranger's never do", () => {
	const page = { "browser.kind": "error", "url.full": "https://app.test/notes/:id?search=soup" };
	const other = { "url.full": "https://app.test/settings" };
	const person = { ...page, "user.id": "ada" };
	expect(lineOf("Browser error", new Error("a"), person).kind).not.toBe(lineOf("Browser error", new Error("b"), person).kind);
	expect(lineOf("Browser error", new Error("a"), person).place).toBe("/notes/:id");
	expect(lineOf("Browser error", new Error("a"), person).kind).not.toBe(lineOf("Browser error", new Error("a"), { ...person, ...other }).kind);
	expect(lineOf("Browser error", new Error("a"), page).kind).toBe(lineOf("Browser error", new Error("b"), { ...page, ...other }).kind);
	expect(lineOf("Browser error", new Error("a"), page).place).toBeNull();
});
