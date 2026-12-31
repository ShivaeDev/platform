import { Effect, Semaphore } from "effect";
import { HtmlFiles } from "effect/ui/html";
import { OnTheirWay } from "@shivaedev/contract/OnTheirWay.ts";
import { BadRequest, type NotFound } from "@shivaedev/errors/taxonomy.ts";
import { putPhoto } from "#client/sendPhoto.ts";
import { type ChosenPhoto, chosenPhoto } from "#client/ui/chosenPhoto.ts";
import { personAtoms } from "#client/ui/personAtoms.ts";
import { type At, forgetPhoto } from "#client/ui/photoOnDevice.ts";

const removedPhoto = new BadRequest({ message: "You removed a photo before it was sent. Save again." });

// Sends a photo that has its id already, for as long as the person is here and not only as long as the page. Every command that names it waits.
export const departPhoto = Effect.fnUntraced(function* (at: At, photo: Effect.Effect<Blob, BadRequest | NotFound>) {
	const { id } = at;
	const registry = yield* personAtoms;
	const onTheirWay = yield* OnTheirWay;
	const atom = chosenPhoto(id);
	const release = registry.mount(atom);
	const turn = yield* Semaphore.make(1);
	let arrived = false;
	// A command that waits for a photo which is then removed must say so: it would name one that the server never gets.
	const stays = Effect.suspend(() => (onTheirWay.has(id) ? Effect.void : removedPhoto));
	function tells(now: Partial<ChosenPhoto>) {
		return Effect.sync(() => registry.set(atom, { problem: null, sending: false, url: null, ...registry.get(atom), ...now }));
	}
	const sends: Effect.Effect<void, unknown> = Effect.gen(function* () {
		yield* tells({ problem: null, sending: true });
		const body = yield* photo;
		yield* stays;
		yield* tells({ url: yield* Effect.orElseSucceed(HtmlFiles.readAsDataUrl(body), () => null) });
		yield* putPhoto(id, body);
		yield* stays;
		arrived = true;
		onTheirWay.delete(id);
		yield* forgetPhoto(at);
		yield* tells({ sending: false });
		release();
	}).pipe(Effect.tapError(({ message }) => tells({ problem: message, sending: false })));
	const arrives: Effect.Effect<void, unknown> = turn.withPermit(Effect.suspend(() => (arrived ? Effect.void : Effect.andThen(stays, sends))));
	onTheirWay.set(id, arrives);
	yield* Effect.forkDetach(Effect.ignore(arrives), { startImmediately: true });
});
