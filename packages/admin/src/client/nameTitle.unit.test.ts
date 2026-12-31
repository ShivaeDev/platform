import { expect, it } from "vitest";
import { nameTitle } from "#client/nameTitle.ts";

it.each([
	["send-reminder", "Send reminder"],
	["sendReminder", "Send reminder"],
	["notes.count_words", "Notes count words"],
	["mail", "Mail"],
])("writes the queue %s as %s", (name, expected) => {
	expect(nameTitle(name)).toBe(expected);
});
