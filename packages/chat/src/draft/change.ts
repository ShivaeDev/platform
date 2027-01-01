import { Effect, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import { AtomRegistry } from "effect/reactivity";
import { Command, Component, type UiAtom } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { type DraftText, kept, written } from "#Draft.ts";

type Sent = Pick<DraftText, "id" | "text">;

const Words = { id: Schema.String, text: Schema.String };
const Stored = Schema.fromJsonString(Schema.Struct({ ...Words, went: Schema.optional(Schema.Struct(Words)) }));

// `sessionApp` gives the pages of a person a store that is emptied when they sign out. A visitor has none, because the next one at this browser may be
// somebody else.
const personStore = Effect.map(Effect.serviceOption(KeyValueStore.KeyValueStore), Option.getOrUndefined);

function placeOf(key: string) {
	return `chat/${key}`;
}

const opened = Effect.fnUntraced(function* (key: string) {
	const store = yield* personStore;
	const registry = yield* AtomRegistry.AtomRegistry;
	if (store === undefined || registry.get(kept(key)).text !== "") {
		return;
	}
	const raw = yield* Effect.orElseSucceed(store.get(placeOf(key)), () => undefined);
	const found = Option.getOrUndefined(Schema.decodeUnknownOption(Stored)(raw));
	if (found !== undefined) {
		registry.update(kept(key), (now) => (now.text === "" ? { ...now, ...found } : now));
	}
});

const changed = Effect.fnUntraced(function* (key: string, change: (now: DraftText) => DraftText) {
	const registry = yield* AtomRegistry.AtomRegistry;
	const next = change(registry.get(kept(key)));
	registry.set(kept(key), next);
	const store = yield* personStore;
	if (store !== undefined) {
		yield* Effect.ignore(next.text === "" ? store.remove(placeOf(key)) : store.set(placeOf(key), Schema.encodeSync(Stored)(next)));
	}
});

function inRegistry<A>(effect: Effect.Effect<A, never, AtomRegistry.AtomRegistry>) {
	return trusted<Effect.Effect<A>>(effect);
}

const Change = Command.make("Draft.change", { args: { change: Schema.Any, key: Schema.String, opens: Schema.Boolean } }, ({ change, key, opens }) =>
	inRegistry(
		(opens ? opened(key) : Effect.void).pipe(Effect.andThen(changed(key, trusted<(now: DraftText) => DraftText>(change))), Effect.as(Component.noop)),
	),
);

export function changeDraft(key: string, change: (now: DraftText) => DraftText): UiAtom.Write {
	return Change.make({ change, key, opens: false });
}

export function addToDraft(key: string, change: (now: DraftText) => DraftText): UiAtom.Write {
	return Change.make({ change, key, opens: true });
}

function without({ fills, id, text }: DraftText, sent: Sent) {
	const rest = text.startsWith(sent.text) ? text.slice(sent.text.length).trimStart() : text;
	return written(id === sent.id ? "" : rest, fills);
}

export function clearDraft(key: string, sent: Sent) {
	return changeDraft(key, (now) => without(now, sent));
}

// It answers with nothing, because a page that is still loading gets the answer before it stands, and could not read the draft yet.
export function openDraft(key: string, arrived: readonly string[]) {
	return addToDraft(key, (now) => (now.went !== undefined && arrived.includes(now.went.id) ? without(now, now.went) : now));
}
