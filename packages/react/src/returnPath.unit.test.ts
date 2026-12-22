import { expect, it, vi } from "vitest";
import { returnPath } from "#returnPath.ts";

const PAGE = "https://notes.test/sign-in";

it.each([
	"https://elsewhere.test/private",
	"//elsewhere.test/private",
	"/\\elsewhere.test/private",
	"///elsewhere.test/private",
	"https://notes.test//elsewhere.test/private",
	"http://notes.test/private",
	"javascript:alert(1)",
	"blob:https://notes.test/token",
	"http://[",
])("signing in never leads to %s", (target) => {
	expect(returnPath(target, PAGE)).toBe("/");
});

it.each([
	["/notes/1?from=list#text", PAGE],
	["https://notes.test/notes/1?from=list#text", PAGE],
	["/notes/1?from=list#text", "capacitor://localhost/sign-in"],
])("signing in leads to %s of the app at %s", (target, page) => {
	expect(returnPath(target, page)).toBe("/notes/1?from=list#text");
});

it("signing in leads on in Safari 16 too, which has neither URL.parse nor URL.canParse", () => {
	class OlderUrl extends URL {}
	Object.defineProperties(OlderUrl, { canParse: { value: undefined }, parse: { value: undefined } });
	vi.stubGlobal("URL", OlderUrl);
	try {
		expect(returnPath("/notes/1", PAGE)).toBe("/notes/1");
		expect(returnPath("http://[", PAGE)).toBe("/");
	} finally {
		vi.unstubAllGlobals();
	}
});
