import { expect } from "vitest";
import { activeContext, dockerContext } from "#test/dockerContext.ts";

dockerContext.it(
	"without Docker settings, setup's commands reach the daemon of the developer's active Docker context",
	[activeContext("desktop-linux")],
	function* ({ answeredBy, asksDaemon }) {
		yield* asksDaemon();

		expect(yield* answeredBy()).toBe("the desktop's daemon");
	},
);
