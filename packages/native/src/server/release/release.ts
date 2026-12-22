import { Console, Effect, FileSystem, Path, Ref, Result } from "effect";
import type { Platform } from "#projects/platform.ts";
import type { Arrival } from "#server/release/Arrival.ts";
import { prepareAndroid } from "#server/release/android/prepare.ts";
import { checkUpdates } from "#server/release/checkUpdates.ts";
import { cleanCheckout } from "#server/release/cleanCheckout.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";
import { prepareIos } from "#server/release/ios/prepare.ts";
import { refuse } from "#server/release/Refused.ts";
import { type ReleaseRequest, released } from "#server/release/Request.ts";
import { refuseDevelopmentProject } from "#server/release/refuseDevelopmentProject.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { sync } from "#sync.ts";

// Both stores refuse an example's id by themselves, and nobody but the people who install the app would notice its origin.
const EXAMPLE_ORIGIN = /[./]example\.com$/u;

const prepare = Effect.fn("Native.prepare")(function* (platform: Platform, request: ReleaseRequest) {
	const { app, root } = request;
	const checks = yield* Effect.all(
		{
			commit: cleanCheckout(root),
			origin: EXAMPLE_ORIGIN.test(app.origin)
				? refuse(`Declare the origin people use in src/nativeApp.ts; no phone reaches ${app.origin}`)
				: Effect.void,
			project: refuseDevelopmentProject(root, platform),
			store: platform === "android" ? prepareAndroid(request) : prepareIos(request),
			updates: checkUpdates(platform, request),
		},
		{ mode: "result" },
	);
	yield* refuseProblems(checks);
	return yield* Effect.fromResult(Result.all(checks));
});

function whatArrived(arrival: Arrival, store: string, request: ReleaseRequest): string {
	const what = released(request);
	return arrival === "nothing"
		? `${store} released nothing, so no tester gets ${what}. Run the command again once the cause is gone.`
		: `${store} may have received ${what}. Wait half an hour and run the same command again: it stops at once if ${store} has the build, and releases it if not.`;
}

// Keeps the signed file beside the project it came from, which git ignores, under a name that says what it is.
const keep = Effect.fn("Native.keep")(function* (platform: Platform, { app, build, root, version }: ReleaseRequest, file: string, extension: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const kept = path.join(root, platform, "releases", `${app.id}-${version}-${build}.${extension}`);
	yield* fs.makeDirectory(path.dirname(kept), { recursive: true });
	yield* fs.copyFile(file, kept);
	return kept;
});

export const release = Effect.fn("Native.release")(function* (platform: Platform, request: ReleaseRequest) {
	const fs = yield* FileSystem.FileSystem;
	yield* Console.log("Checking everything the release needs");
	const { commit, store } = yield* prepare(platform, request);
	const arrival = yield* Ref.make<Arrival>("nothing");
	const outcome = Effect.map(Ref.get(arrival), (arrived) => whatArrived(arrived, store.store, request));
	function explained({ message }: { readonly message: string }) {
		return Effect.flatMap(outcome, (line) => new ReleaseFailed({ message: `${message}\n${line}` }));
	}
	// The folder of everything made on the way to the signed file. Its scope removes it also after a failure or an interruption.
	const folder = yield* fs.realPath(yield* fs.makeTempDirectoryScoped({ prefix: "shivaedev-native-release-" }));
	yield* Effect.gen(function* () {
		yield* Console.log(`Building the page and the ${platform} project from commit ${commit}`);
		yield* sync(request.root, [platform]);
		yield* cleanCheckout(request.root);
		const { facts, file } = yield* store.make(folder);
		const kept = yield* keep(platform, request, file, store.extension);
		yield* Console.log(`Signed and checked ${released(request)}: ${facts}\n${kept}`);
		if (request.dryRun) {
			yield* Console.log(`This was a dry run, so nothing was uploaded. Without --dry-run that file goes to ${store.destination}`);
			return;
		}
		yield* Console.log(`Uploading to ${store.store}`);
		yield* Console.log(yield* store.upload(kept, arrival));
	}).pipe(
		Effect.onInterrupt(() => Effect.flatMap(outcome, (line) => Console.error(`Interrupted. ${line}`))),
		Effect.catchTags({ CommandFailed: explained, PlatformError: explained, ReleaseFailed: explained, SyncFailed: explained }),
	);
}, Effect.scoped);
