import { expect, it } from "vitest";
import { newer } from "#newer.ts";

it("a release is newer than its own preview and than a lower number, and never than itself or what came after it", () => {
	expect([
		newer("8.0.0", "8.0.0-rc.1"),
		newer("0.10.0", "0.9.3"),
		newer("1.2.0", "^1.0.0"),
		newer("8.0.0-rc.1", "8.0.0"),
		newer("1.2.0", "1.2.0"),
	]).toStrictEqual([true, true, true, false, false]);
});
