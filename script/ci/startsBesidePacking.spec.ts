import { expect } from "vitest";
import { packedRun } from "#ci/test-support/packedRun.ts";

packedRun.it("a packed starter that is ready early takes the archives as soon as they are uploaded", [], function* (run) {
	yield* run.starterWaits();
	yield* run.untilStarterAsksAgainLater();
	yield* run.uploadsArchives(41);

	expect(yield* run.fiveSecondsPass()).toBe("archive of upload 41");
});

packedRun.it("a packed starter that runs again uses the archives of the attempt before, also when that attempt failed later", [], function* (run) {
	yield* run.uploadsArchives(41);
	yield* run.packingJobEnds("failure");
	yield* run.starterWaits();

	expect(yield* run.starterGets()).toBe("archive of upload 41");
});

packedRun.it("a packed starter fails at once when the packing job ended without archives", [], function* (run) {
	yield* run.packingJobEnds("failure");
	yield* run.starterWaits();

	expect(yield* run.starterGets()).toBe('failed: The job "packed consumers" ended with failure before it uploaded the package archives.');
});

packedRun.it("a packed starter keeps waiting when GitHub fails to answer once", [], function* (run) {
	yield* run.uploadsArchives(41);
	yield* run.gitHubFailsOnce();
	yield* run.starterWaits();
	yield* run.untilStarterRetries();

	expect(yield* run.aSecondPasses()).toBe("archive of upload 41");
});

packedRun.it("a packed starter keeps waiting when GitHub lists the upload but does not hand it out yet", [], function* (run) {
	yield* run.uploadsArchives(41);
	yield* run.gitHubDoesNotKnowTheUploadYet();
	yield* run.starterWaits();
	yield* run.untilStarterAsksAgainLater();

	expect(yield* run.fiveSecondsPass()).toBe("archive of upload 41");
});
