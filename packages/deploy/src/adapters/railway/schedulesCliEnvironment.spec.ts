import { expect } from "vitest";
import { noTarget, projectToken, schedulesCli } from "#test-support/schedulesCliStory.ts";

schedulesCli.it("the CLI reads its Bearer token from RAILWAY_API_TOKEN only", [projectToken], function* ({ run }) {
	expect(yield* run([])).toContain("RAILWAY_API_TOKEN");
});

schedulesCli.it("the CLI reads the service and volume instance from the environment, not flags", [noTarget], function* ({ run }) {
	expect(yield* run(["--service-id", "service-1", "--volume-instance-id", "volume-instance-1"])).toContain("RAILWAY_SERVICE_ID");
});
