import { Effect, Semaphore } from "effect";
import { SecureRandom } from "effect/crypto";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { HtmlFiles } from "effect/ui/html";
import { OnTheirWay } from "@shivaedev/contract/OnTheirWay.ts";
import type { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { shrinkPhoto } from "#client/adapters/shrinkPhoto.ts";
import { putPhoto } from "#client/sendPhoto.ts";
import { type ChosenPhoto, chosenPhoto } from "#client/ui/chosenPhoto.ts";
import { type At, forgetPhoto, keepPhoto, keptPhoto } from "#client/ui/photoOnDevice.ts";

// Sends a photo that has its id already, for as long as the person is here and not only as long as the page. Every command that names it waits.
const departs = Effect.fnUntraced(function* (at: At, photo: Effect.Effect<Blob, BadRequest>) {
	const { id } = at;
	// The type of a plain Command may ask for no service. The person's atoms are there all the same, because `ChosenPhotos` reads them.
	const registry = yield* Effect.flatMap(Effect.serviceOption(AtomRegistry), Effect.fromOption).pipe(Effect.orDie);
	const onTheirWay = yield* OnTheirWay;
	const atom = chosenPhoto(id);
	const release = registry.mount(atom);
	const turn = yield* Semaphore.make(1);
	function tells(now: Partial<ChosenPhoto>) {
		return Effect.sync(() => registry.set(atom, { problem: null, sending: false, url: null, ...registry.get(atom), ...now }));
	}
	const sends: Effect.Effect<void, unknown> = Effect.gen(function* () {
		yield* tells({ problem: null, sending: true });
		const body = yield* photo;
		if (!onTheirWay.has(id)) {
			return;
		}
		yield* tells({ url: yield* Effect.orElseSucceed(HtmlFiles.readAsDataUrl(body), () => null) });
		yield* putPhoto(id, body);
		onTheirWay.delete(id);
		yield* forgetPhoto(at);
		yield* tells({ sending: false });
		release();
	}).pipe(Effect.tapError(({ message }) => tells({ problem: message, sending: false })));
	const arrives: Effect.Effect<void, unknown> = turn.withPermit(Effect.suspend(() => (onTheirWay.get(id) === arrives ? sends : Effect.void)));
	onTheirWay.set(id, arrives);
	yield* Effect.forkDetach(Effect.ignore(arrives), { startImmediately: true });
});

export const choosePhoto = Effect.fnUntraced(function* (file: Blob, place?: string) {
	const at = { id: yield* Effect.sync(() => SecureRandom.uuidV4Unsafe()), ...(place !== undefined && { place }) };
	const onTheirWay = yield* OnTheirWay;
	const photo = yield* Effect.cached(Effect.tap(shrinkPhoto(file), (small) => (onTheirWay.has(at.id) ? keepPhoto(at, small) : Effect.void)));
	yield* departs(at, photo);
	return { id: at.id, photo };
});

export const resumePhoto = Effect.fnUntraced(function* (at: At) {
	const onTheirWay = yield* OnTheirWay;
	const photo = onTheirWay.has(at.id) ? undefined : yield* keptPhoto(at);
	if (photo !== undefined && !onTheirWay.has(at.id)) {
		yield* departs(at, Effect.succeed(photo));
	}
});

export const retryPhoto = Effect.fnUntraced(function* (id: string) {
	yield* Effect.ignore((yield* OnTheirWay).get(id) ?? Effect.void);
});

export const dropPhoto = Effect.fnUntraced(function* (at: At) {
	(yield* OnTheirWay).delete(at.id);
	yield* forgetPhoto(at);
});
