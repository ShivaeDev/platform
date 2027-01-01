import { expect, it } from "vitest";
import { retailCode } from "#scanning/retailCode.ts";

it.each([
	["a European product", "5201054017395", "5201054017395"],
	["a small European pack", "96385074", "96385074"],
	["an American product", "036000291452", "0036000291452"],
	["an American product in Safari", "0036000291452", "0036000291452"],
	["a small American pack", "04252614", "0042100005264"],
	["a small American pack in Safari", "0042100005264", "0042100005264"],
	["a carton", "15400141288763", "15400141288763"],
])("%s is read", (_what, read, code) => {
	expect(retailCode(read)).toBe(code);
});

it.each([
	["one wrong digit", "5201054017396"],
	["half of a code", "520105401"],
	["the words of another code", "https://example.com"],
])("%s is not", (_what, read) => {
	expect(retailCode(read)).toBeUndefined();
});
