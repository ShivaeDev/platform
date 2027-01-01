import { expect, it } from "vitest";
import { redactBrowserText } from "#redactBrowserText.ts";

it.each([
	[`Unexpected token 'y', "yes, maybe later" is not valid JSON`, `Unexpected token '<redacted>', "<redacted>" is not valid JSON`],
	[String.raw`TypeError: "she said \"stay\" yesterday" is not a function`, `TypeError: "<redacted>" is not a function`],
	["Can't parse 'yes, maybe later'", "Can't parse '<redacted>'"],
	["Invalid value `first line\nsecond line`", "Invalid value `<redacted>`"],
	["Unterminated string in 'we fought about", "Unterminated string in '<redacted>'"],
	["Give each Stars its own `key`, not `my diary`", "Give each Stars its own `key`, not `<redacted>`"],
	["Cannot save token=abc at /notes?draft=dinner", "Cannot save token=<redacted> at /notes?draft=<redacted>"],
])("masks what a person typed in %s", (input, expected) => {
	expect(redactBrowserText(input)).toBe(expected);
});
