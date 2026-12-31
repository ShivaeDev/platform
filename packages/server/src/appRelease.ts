import { Config, Effect } from "effect";

function text(name: string) {
	return Config.String(name).pipe(Config.withDefault(""));
}

export const appRelease = Effect.gen(function* () {
	const commit = yield* text("RAILWAY_GIT_COMMIT_SHA");
	if (commit !== "") {
		return commit;
	}
	if ((yield* text("RAILWAY_REPLICA_ID")) !== "") {
		yield* Effect.logWarning("RAILWAY_GIT_COMMIT_SHA is not set, so the workers of this release do not wait for the workers of the one before");
	}
	return undefined;
});
