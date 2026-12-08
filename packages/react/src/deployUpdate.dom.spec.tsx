import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deployStory } from "#test/deploy-update/story.tsx";

deployStory.it(
	"a loaded tab hears the replacement host on its existing live connection and offers reload",
	[],
	function* ({ openTab, restart, waitForVersion, status, shown, sockets, reload, reloads }) {
		yield* openTab("build-a");
		yield* outcomes([
			["deploy status", () => status(), { available: "false", version: "build-a" }],
			["shared sockets", () => sockets(), ["/rpc"]],
			["application", () => shown(), expect.stringContaining("Application ready")],
		]);
		yield* restart("build-b");
		yield* waitForVersion("build-b");
		expect(yield* status()).toStrictEqual({ available: "true", version: "build-b" });
		yield* reload();
		expect(yield* reloads()).toStrictEqual(["reload requested"]);
	},
);

deployStory.it("a host without a build ID serves the application without offering a deploy", [], function* ({ restart, openTab, status, shown }) {
	yield* restart(undefined);
	yield* openTab("build-a");
	yield* outcomes([
		["application", () => shown(), expect.stringContaining("Application ready")],
		["deploy status", () => status(), { available: "false", version: "Waiting for host" }],
	]);
});
