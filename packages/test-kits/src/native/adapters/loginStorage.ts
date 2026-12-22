import { type Context, type Duration, Effect } from "effect";
import type { Phone } from "#native/adapters/phonePlugins.ts";

// What a story does to the phone's secure storage and reads of the login that the app keeps there under `key`.
export function loginStorage(phone: Phone, key: string) {
	return {
		locksStorage: (locked: boolean) =>
			Effect.sync(() => {
				phone.locked = locked;
			}),
		loginLeavesPhone: () => phone.stored.get(key)?.leavesPhone === true,
		savedLogin: () => phone.stored.get(key)?.value,
		slowsStorage: (answersAfter: Duration.Input | undefined) =>
			Effect.contextWith((context: Context.Context<never>) =>
				Effect.sync(() => {
					phone.storageAnswers = answersAfter === undefined ? undefined : () => Effect.runPromiseWith(context)(Effect.sleep(answersAfter));
				}),
			),
		spoilsLogin: () =>
			Effect.sync(() => {
				phone.spoiled = true;
			}),
	};
}
