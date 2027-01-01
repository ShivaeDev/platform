import { Clock, Context, Effect, Layer, Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { AuthSession } from "#authSession.ts";
import { deviceStorage } from "#deviceStorage.ts";
import type { Visitor } from "#ui/decide.ts";
import { type LookOfReads, lookOfReads } from "#ui/look.ts";
import { pageClock } from "#ui/rested.ts";
import { type Running, runningApp } from "#ui/runningApp.ts";
import { NOBODY_YET, type Seated, seatOf } from "#ui/seatOf.ts";

export interface VisitorAuth {
	readonly actions: { readonly signOut: Atom.AtomResultFn<void, unknown, unknown> };
	readonly session: AuthSession<RememberedSession | null, unknown>;
}

export const leaving = Atom.keepAlive(Atom.make(false));

export const landing = Atom.keepAlive(Atom.make<string | undefined>(undefined));

export const refusedSession = Atom.keepAlive(Atom.make<string | undefined>(undefined));

// The last answer counts, also while a new check runs or fails: who somebody was a moment ago is a better guess than nobody.
export function visitorOf({ session }: VisitorAuth): Atom.Atom<Seated> {
	const visitor = Atom.make((get): Visitor => {
		const check = get(session.atom);
		const answered = Option.getOrUndefined(AsyncResult.value(check));
		if (answered === undefined) {
			return { _tag: "Unknown", failed: AsyncResult.isFailure(check) };
		}
		if (answered === null || answered.session.id === get(refusedSession)) {
			return { _tag: "SignedOut", leaving: get(leaving) };
		}
		return { _tag: "SignedIn", checking: AsyncResult.isSuccess(check) && check.waiting, session: answered };
	});
	return Atom.keepAlive(
		Atom.make((get): Seated => {
			const now = get(visitor);
			const before = Option.getOrUndefined(get.self<Seated>());
			return { ...now, seat: seatOf(now, before?.seat ?? NOBODY_YET) };
		}),
	);
}

// Outlives every session: the check of who is signed in and the sign-out live here, a person's own data never does.
export class PageRegistry extends Context.Service<PageRegistry, AtomRegistry.AtomRegistry>()("@shivaedev/client/PageRegistry") {}

export function pageRegistry(device: Layer.Layer<never>, look: LookOfReads, app: Running): Layer.Layer<AtomRegistry.AtomRegistry | PageRegistry> {
	return Layer.effectContext(
		Effect.gen(function* () {
			const registry = yield* Effect.acquireRelease(
				Effect.sync(() => AtomRegistry.make({ "defaultIdleTTL": 400 })),
				(open) => Effect.sync(() => open.dispose()),
			);
			registry.set(deviceStorage, device);
			registry.set(pageClock, yield* Clock.Clock);
			registry.set(lookOfReads, look);
			registry.set(runningApp, app);
			return Context.make(AtomRegistry.AtomRegistry, registry).pipe(Context.add(PageRegistry, registry));
		}),
	);
}
