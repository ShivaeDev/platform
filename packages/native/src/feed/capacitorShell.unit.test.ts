import capacitor from "@capacitor/core/package.json" with { type: "json" };
import { expect, it } from "vitest";
import { CAPACITOR } from "#feed/capacitorShell.ts";

it("a page names the major version of the Capacitor it is built with", () => {
	expect(capacitor.version.split(".")[0]).toBe(String(CAPACITOR));
});
