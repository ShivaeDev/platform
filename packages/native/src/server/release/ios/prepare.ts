import { Console, Effect, type Ref, Result } from "effect";
import type { Arrival } from "#server/release/Arrival.ts";
import { apiKey } from "#server/release/ios/apiKey.ts";
import { buildArchive, signArchive } from "#server/release/ios/buildArchive.ts";
import { checkApp } from "#server/release/ios/checkApp.ts";
import { checkXcode } from "#server/release/ios/checkXcode.ts";
import { highestTestFlightBuild } from "#server/release/ios/highestTestFlightBuild.ts";
import { signingTeam } from "#server/release/ios/signingTeam.ts";
import { uploadToTestFlight } from "#server/release/ios/uploadToTestFlight.ts";
import { refuse } from "#server/release/Refused.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { usedBuild } from "#server/release/usedBuild.ts";

const checkAppStoreConnect = Effect.fn("Native.checkAppStoreConnect")(function* ({ app, build, root }: ReleaseRequest) {
	const key = yield* apiKey(root);
	const used = usedBuild("App Store Connect", build, yield* highestTestFlightBuild(app, key));
	return used.length === 0 ? key : yield* refuse(...used);
});

export const prepareIos = Effect.fn("Native.prepareIos")(function* (request: ReleaseRequest) {
	const { app, root } = request;
	const checks = yield* Effect.all({ key: checkAppStoreConnect(request), team: signingTeam(app), xcode: checkXcode(app) }, { mode: "result" });
	yield* refuseProblems(checks);
	const { key, team } = yield* Effect.fromResult(Result.all(checks));
	return {
		destination: "TestFlight",
		extension: "ipa",
		make: Effect.fnUntraced(function* (folder: string) {
			yield* Console.log("Building the iOS app, which takes some minutes");
			const archive = yield* buildArchive(request, team, folder);
			yield* Console.log("Signing it for the App Store");
			const file = yield* signArchive(root, team, key, archive);
			return { facts: yield* checkApp(request, file, team), file };
		}),
		store: "App Store Connect",
		upload: (file: string, arrival: Ref.Ref<Arrival>) => uploadToTestFlight(request, key, file, arrival),
	};
});
