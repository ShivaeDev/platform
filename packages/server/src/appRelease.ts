import { Config, Effect } from "effect";

function text(name: string) {
	return Config.String(name).pipe(Config.withDefault(""));
}

export const appRelease = Effect.gen(function* () {
	const commit = yield* text("RAILWAY_GIT_COMMIT_SHA");
	return commit === "" ? undefined : commit;
});

export const announcedRelease = Effect.gen(function* () {
	const release = yield* appRelease;
	if (release === undefined && (yield* text("RAILWAY_REPLICA_ID")) !== "") {
		yield* Effect.logWarning(
			"RAILWAY_GIT_COMMIT_SHA is not set, so open pages do not learn of this release and its workers do not wait for the workers of the one before",
		);
	}
	return release;
});
