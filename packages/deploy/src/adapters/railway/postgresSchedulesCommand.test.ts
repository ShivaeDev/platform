import { expect } from "vitest";
import { legacyToken, noTarget, schedulesCli } from "#test-support/schedulesCliStory.ts";

schedulesCli.it("the CLI reads the token from RAILWAY_TOKEN only", [legacyToken], ({ run }) => {
	expect(run([])).toContain("RAILWAY_TOKEN");
});

schedulesCli.it("the CLI reads the service and volume instance from the environment, not flags", [noTarget], ({ run }) => {
	expect(run(["--service-id", "service-1", "--volume-instance-id", "volume-instance-1"])).toContain("RAILWAY_SERVICE_ID");
});
