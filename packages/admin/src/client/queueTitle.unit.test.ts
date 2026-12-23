import { expect, it } from "vitest";
import { queueTitle } from "#client/queueTitle.ts";

it.each([
	["send-reminder", "Send reminder"],
	["sendReminder", "Send reminder"],
	["notes.count_words", "Notes count words"],
	["mail", "Mail"],
])("writes the queue %s as %s", (name, expected) => {
	expect(queueTitle(name)).toBe(expected);
});
