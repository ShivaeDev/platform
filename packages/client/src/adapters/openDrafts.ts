import { Clock, Effect, type Layer, Option, Semaphore } from "effect";
import { browserDraftFiles } from "#adapters/browserDraftFiles.ts";
import { browserDraftStorage } from "#adapters/browserDraftStorage.ts";
import type { DraftPersistence } from "#adapters/draftSession.ts";
import { DraftStorageProvider } from "#DraftStorage.ts";

// Only tests give another draft storage; an app keeps drafts in the browser.
const provider = Effect.flatMap(Effect.serviceOption(DraftStorageProvider), (given) =>
	Option.isSome(given) ? Effect.succeed(given.value) : Effect.provide(DraftStorageProvider, browserDraftStorage),
);

export function openDrafts(device: Layer.Layer<never>): DraftPersistence {
	const opened = Effect.runSync(Effect.cached(Effect.provide(provider, device)));
	const clock = Effect.runSync(Clock.Clock);
	return {
		files: browserDraftFiles,
		now: () => clock.currentTimeMillisUnsafe(),
		queue: Semaphore.makeUnsafe(1),
		storage: () => Effect.map(opened, (open) => open()),
	};
}
