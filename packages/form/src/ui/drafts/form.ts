import { Effect, Equal, Option } from "effect";
import { type DraftSession, draftOperation } from "@shivaedev/client/adapters/draftSession.ts";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";
import { VisitorEmail } from "@shivaedev/client/ui/VisitorEmail.ts";
import { draftOfEarlierDay, type EarlierDay } from "#ui/drafts/fromEarlierDay.ts";
import { fromKept, startKept, toKept } from "#ui/drafts/kept.ts";
import { type Draft, encoded, NO_DRAFT, storedDraft, withDraft, withoutSent } from "#ui/drafts/stored.ts";
import { fieldAt } from "#ui/schema/fieldAt.ts";
import type { Group, Values } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { FormState } from "#ui/state/form.ts";

const EMAIL = "email";

function changes(session: DraftSession, name: string, change: (raw: string | null, now: number) => string | null) {
	const key = session.keyOf(name);
	return Effect.gen(function* () {
		const storage = yield* draftOperation(session.storage);
		const raw = yield* draftOperation(() => storage.getItem(key));
		const next = change(raw, session.now());
		if (!session.active || next === raw) {
			return;
		}
		yield* draftOperation(() => (next === null ? storage.removeItem(key) : storage.setItem(key, next)));
	});
}

const movesToToday = Effect.fnUntraced(function* (session: DraftSession, name: string, earlier: readonly EarlierDay[]) {
	const storage = yield* draftOperation(session.storage);
	for (const each of earlier) {
		const from = session.keyOf(each.name);
		const draft = draftOfEarlierDay(yield* draftOperation(() => storage.getItem(from)), each);
		const next = draft && encoded(draft, session.now());
		if (next && session.active) {
			yield* draftOperation(() => storage.setItem(session.keyOf(name), next));
			yield* draftOperation(() => storage.removeItem(from));
			return next;
		}
	}
	return null;
});

export type FormDrafts = ReturnType<typeof formDrafts>;

// The typed text of one kind of form on this device. `shown` holds every field that the form has ever drawn.
export function formDrafts(plan: Group, starting: () => Values) {
	const shown = new Set<string>();
	function isShown(path: string) {
		return [...shown].some((name) => isInside(path, name));
	}
	function draftOf({ byHand, start, submitted, typed, typedOver }: FormState, files: Pick<ReadonlyMap<string, unknown>, "has">): Draft {
		const kept = toKept(plan, Object.fromEntries(Object.entries(typed).filter(([path]) => !files.has(path))));
		const fields = new Set(Object.keys(kept).map((path) => fieldAt(plan, path)[0]));
		if (Object.keys(kept).length === 0) {
			return NO_DRAFT;
		}
		const over = Object.fromEntries(Object.entries(typedOver).filter(([field]) => fields.has(field)));
		// A made up default, such as an id, must stay the same once a save has gone out with it, or trying again would add a second record. Before
		// that a second tab makes its own, or the texts of both would be saved under one id.
		if (!submitted) {
			return { byHand: byHand.filter((path) => path in kept), start: {}, typed: kept, typedOver: over };
		}
		const fresh = starting();
		const made = Object.fromEntries(Object.entries(start).filter(([path, value]) => !Equal.equals(value, fresh[path])));
		return { byHand: byHand.filter((path) => path in kept), start: startKept(plan, made, "to"), typed: kept, typedOver: over };
	}
	return {
		draftOf,
		keep: Effect.fnUntraced(function* (name: string, draft: Draft) {
			const session = yield* PersonDrafts;
			session?.run(changes(session, name, (raw, now) => withDraft(plan, raw, draft, shown, now)));
			const visitor = yield* VisitorEmail;
			if (visitor !== undefined && typeof draft.typed[EMAIL] === "string") {
				visitor.value = draft.typed[EMAIL];
			}
		}),
		open: Effect.fnUntraced(function* (name: string, earlier: (now: number) => readonly EarlierDay[]) {
			const session = yield* PersonDrafts;
			if (session === undefined) {
				const { value = "" } = (yield* VisitorEmail) ?? {};
				return value === "" ? NO_DRAFT : { ...NO_DRAFT, start: fromKept(plan, { [EMAIL]: value }) };
			}
			const read = Effect.gen(function* () {
				const storage = yield* draftOperation(session.storage);
				const raw = yield* draftOperation(() => storage.getItem(session.keyOf(name)));
				return raw ?? (yield* movesToToday(session, name, earlier(session.now())));
			});
			const { byHand, start, typed, typedOver } = storedDraft(Option.getOrNull(yield* session.inTurn(read)));
			const here = Object.fromEntries(Object.entries(typed).filter(([path]) => isShown(path) || !byHand.includes(path)));
			return { byHand, start: startKept(plan, start, "from"), typed: fromKept(plan, here), typedOver };
		}),
		settle: Effect.fnUntraced(function* (name: string, sent: Values) {
			const session = yield* PersonDrafts;
			session?.run(changes(session, name, (raw, now) => withoutSent(plan, raw, sent, now)));
		}),
		shown,
	};
}
