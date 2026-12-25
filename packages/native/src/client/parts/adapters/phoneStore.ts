import { AppUpdateResultCode } from "@capawesome/capacitor-app-update";
import { Effect, Queue, Schema, Stream } from "effect";
import { answer, call, registerListener } from "#client/adapters/phoneCalls.ts";
import { NativeFailed } from "#client/NativeFailed.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { StorePlugins } from "#client/parts/StorePlugins.ts";
import { type DownloadNews, newsOf, offerOf } from "#client/parts/storeAnswers.ts";
import { storeCountry } from "#client/parts/storeCountry.ts";
import type { NativeApp } from "#NativeApp.ts";

const decodeLookup = Schema.decodeUnknownEffect(Schema.Struct({ results: Schema.NonEmptyArray(Schema.Struct({ trackId: Schema.Int })) }));

// Google Play refuses to answer an app it did not install. Apple's lookup answers every build, so an older one from elsewhere is offered
// the App Store's page as well.
export const phoneStore = Effect.fnUntraced(function* ({ id }: NativeApp) {
	const { platform } = yield* PhonePlugins;
	const { http, updates } = yield* StorePlugins;
	const country = yield* storeCountry;
	const info = answer("The store did not say whether it has an update", () => updates.getAppUpdateInfo({ country }));
	const appStorePage = Effect.gen(function* () {
		const message = "The App Store did not say the number of the app's page";
		const { data } = yield* answer(message, () =>
			http.get({ connectTimeout: 10_000, responseType: "json", url: `https://itunes.apple.com/lookup?bundleId=${id}&country=${country}` }),
		);
		const { results } = yield* Effect.mapError(decodeLookup(data), (cause) => new NativeFailed({ cause, message }));
		return { appId: String(results[0].trackId) };
	});

	return {
		// False when the person declines. Play takes each answer about an update for one download only, so every download asks first. The
		// download itself has no limit, because Play's dialog waits for the person.
		download: Effect.gen(function* () {
			yield* info;
			const { code } = yield* call("The store's download did not start", () => updates.startFlexibleUpdate());
			if (code === AppUpdateResultCode.OK || code === AppUpdateResultCode.CANCELED) {
				return code === AppUpdateResultCode.OK;
			}
			return yield* new NativeFailed({ message: `The store's download did not start: ${AppUpdateResultCode[code]}` });
		}),
		news: Stream.callback<DownloadNews, NativeFailed>((queue) =>
			registerListener(() =>
				updates.addListener("onFlexibleUpdateStateChange", (state) => {
					const news = newsOf(state);
					if (news !== undefined) {
						Queue.offerUnsafe(queue, news);
					}
				}),
			).pipe(Effect.mapError((cause) => new NativeFailed({ cause, message: "The store does not report its downloads" }))),
		),
		offer: Effect.map(info, offerOf),
		openPage: Effect.flatMap(platform.getPlatform() === "ios" ? appStorePage : Effect.succeed({}), (page) =>
			call("The store's page did not open", () => updates.openAppStore(page)),
		),
		restart: call("The store did not install the update", () => updates.completeFlexibleUpdate()),
	};
});

export type PhoneStore = Effect.Success<ReturnType<typeof phoneStore>>;
