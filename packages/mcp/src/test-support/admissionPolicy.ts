import { Config, ConfigProvider, Deferred, Effect } from "effect";

export const admissionPolicy = Effect.gen(function* () {
	const state = {
		admitted: new Set<string>(),
		entered: yield* Deferred.make<void>(),
		nextCheckWaits: false,
		resume: yield* Deferred.make<void>(),
		unavailable: false,
	};
	const readList = Effect.gen(function* () {
		if (state.unavailable) {
			return yield* Effect.fail(new Config.ConfigError(new ConfigProvider.SourceError({ message: "The admission list is unavailable" })));
		}
		const listed = [...state.admitted].map((accountId) => ({ accountId, providerId: "story" }));
		if (state.nextCheckWaits) {
			state.nextCheckWaits = false;
			yield* Deferred.succeed(state.entered, undefined);
			yield* Deferred.await(state.resume);
		}
		return listed;
	});
	return { policy: { accounts: Config.mapEffect(Config.succeed(undefined), () => readList) }, state };
});
