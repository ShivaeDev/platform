import { expect } from "vitest";
import { moduleConnections, noteOpen } from "#test/routed-connection/story.tsx";

moduleConnections.it(
	"a module screen and the shell show the session's connection reconnecting while the socket is down and live once it returns",
	[noteOpen],
	function* ({ browserOnline, dropSocket, outagePasses, restoreSocket, settleStatus, shown }) {
		expect(yield* shown()).toStrictEqual({ note: "One", screen: "live", shell: "live" });

		yield* dropSocket();
		yield* outagePasses();

		expect(yield* shown()).toStrictEqual({ note: "One", screen: "reconnecting", shell: "reconnecting" });

		yield* restoreSocket();
		yield* browserOnline();
		yield* settleStatus();

		expect(yield* shown()).toStrictEqual({ note: "One", screen: "live", shell: "live" });
	},
);
