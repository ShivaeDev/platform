import { Effect, FiberHandle } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";
import { newId } from "#adapters/newId.ts";
import { type Address, answering } from "#talk/answering.ts";
import { asked, retried, stopped, stoppedCall } from "#talk/steps.ts";
import { newTalk, type Talk } from "#talk/Talk.ts";

export type Asks = { readonly _tag: "Ask"; readonly id: string; readonly text: string } | { readonly _tag: "Retry" };
export type Act = { readonly _tag: "Clear" | "Stop" } | { readonly _tag: "StopCall"; readonly id: string };

// A conversation and all that somebody can do with it. Both Atoms stand in the registry of the person, so an answer goes on when they leave the page, and
// ends when they sign out.
export function conversation<R>({ browser, path }: Address<R>) {
	const talk = Atom.writable<Talk, Talk>(
		() => newTalk,
		(ctx, next) => ctx.setSelf(next),
	).pipe(Atom.keepAlive);
	const answer = Atom.make(FiberHandle.make<void, never>()).pipe(Atom.keepAlive);

	const ask = Effect.fnUntraced(function* (act: Asks, forwardedProps: unknown) {
		const registry = yield* AtomRegistry.AtomRegistry;
		const before = registry.get(talk);
		const run = newId();
		const now = act._tag === "Ask" ? asked(before, { id: act.id, run, text: act.text }) : retried(before, run);
		if (now !== before) {
			registry.set(talk, now);
			const handle = yield* AtomRegistry.getResult(registry, answer);
			yield* FiberHandle.run(handle, Effect.scoped(answering({ browser, forwardedProps, path, run, talk })));
		}
	});
	const does = Effect.fnUntraced(function* (act: Act) {
		const registry = yield* AtomRegistry.AtomRegistry;
		if (act._tag === "StopCall") {
			return registry.update(talk, (now) => stoppedCall(now, act.id));
		}
		registry.update(talk, act._tag === "Stop" ? stopped : () => newTalk);
		const handle = yield* AtomRegistry.getResult(registry, answer);
		// Nothing in its place ends the answer without a wait for a tool that cleans up.
		yield* FiberHandle.run(handle, Effect.void);
	});
	return { ask, does, talk };
}
