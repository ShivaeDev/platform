import { expect, it } from "vitest";
import { trustedProxyRanges } from "#server/trustedProxyRanges.ts";

for (const [reason, trust, ranges] of [
	["no proxy trust", undefined, []],
	["a list with an invalid entry", "127.0.0.1,invalid", []],
	["a padded list of an IPv6 and an IPv4 range", " 2001:db8::/32, 127.0.0.0/8 ", ["2001:db8::/32", "127.0.0.0/8"]],
	["an IPv4-mapped range in hex", "::ffff:7f00:0/104", ["127.0.0.0/8"]],
	["an IPv6 range that contains the mapped space", "::/64", ["::/64", "0.0.0.0/0"]],
] as const) {
	it(`${reason} normalizes to ${JSON.stringify(ranges)}`, () => {
		expect(trustedProxyRanges(trust)).toStrictEqual(ranges);
	});
}
