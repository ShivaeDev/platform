import { expect, it } from "vitest";
import { redactBrowserText } from "#redactBrowserText.ts";

it.each([
	["Can't parse 'yes, maybe later'", "Can't parse '<redacted>'"],
	[`Unexpected token 'y', "yes, maybe later" is not valid JSON`, `Unexpected token '<redacted>', "<redacted>" is not valid JSON`],
	[`TypeError: "we fought about the ending" is not a function`, `TypeError: "<redacted>" is not a function`],
	[String.raw`TypeError: "she said \"stay\" yesterday" is not a function`, `TypeError: "<redacted>" is not a function`],
	["Invalid value `first line\nsecond line`", "Invalid value `<redacted>`"],
	["Unterminated string in 'we fought about", "Unterminated string in '<redacted>'"],
	["Cannot save token=abc at /notes?draft=dinner", "Cannot save token=<redacted> at /notes?draft=<redacted>"],
])("masks what a person typed in %s", (input, expected) => {
	expect(redactBrowserText(input)).toBe(expected);
});
