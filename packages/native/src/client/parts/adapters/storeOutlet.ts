import { Effect } from "effect";
import { answer, call } from "#client/adapters/phoneCalls.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { storeCountry } from "#client/parts/storeCountry.ts";
import { UpdatePlugins } from "#client/parts/UpdatePlugins.ts";

// Where the person gets a newer build. Apple's lookup finds an app only once it is public in that country, and until then each build
// came from TestFlight. Without an answer it is the store.
export const storeOutlet = Effect.gen(function* () {
	const { platform } = yield* PhonePlugins;
	const { leaveFor, updater } = yield* UpdatePlugins;
	const store = { by: "store", take: call("The store's page did not open", () => updater.openAppStore()) } as const;
	if (platform.getPlatform() !== "ios") {
		return store;
	}
	const country = yield* storeCountry;
	return yield* answer("The App Store did not say whether it has the app", () => updater.getAppUpdateInfo({ country })).pipe(
		Effect.map(({ availableVersionName }) =>
			availableVersionName === undefined ? ({ by: "testFlight", take: Effect.sync(() => leaveFor("itms-beta://")) } as const) : store,
		),
		Effect.orElseSucceed(() => store),
	);
});
