import { expect, it } from "vitest";
import { wrapJson } from "#server/wrap.ts";

const LONG_ORDER = "rye".repeat(50);

it.each([
	["several members", `["oat","${LONG_ORDER}","rye"]`, ['["oat",', `"${LONG_ORDER}",`, '"rye"]']],
	["one member", `{"order":"${LONG_ORDER}"}`, [`{"order":"${LONG_ORDER}"}`]],
	["a string", `"${LONG_ORDER}"`, [`"${LONG_ORDER}"`]],
])("keeps each member whole when it wraps %s", (_what, json, lines) => {
	expect(wrapJson(json)).toStrictEqual(lines);
});
