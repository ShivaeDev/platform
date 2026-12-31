import { Effect, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import { AtomRegistry } from "effect/reactivity";
import { Command, Component, type UiAtom } from "effect/ui";
import { trusted } from "#adapters/trusted.ts";
import { type DraftText, kept, written } from "#Draft.ts";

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

// Effect takes the services of an app only in a `Command.Service`, so the types of the functions below say that they need the registry.
function inRegistry<A>(effect: Effect.Effect<A, never, AtomRegistry.AtomRegistry>) {
	return trusted<Effect.Effect<A>>(effect);
}

const Change = Command.make("Draft.change", { args: { change: Schema.Any, key: Schema.String, opens: Schema.Boolean } }, ({ change, key, opens }) =>
	inRegistry(
		(opens ? opened(key) : Effect.void).pipe(Effect.andThen(changed(key, trusted<(now: DraftText) => DraftText>(change))), Effect.as(Component.noop)),
	),
);
const Open = Command.make("Draft.open", { args: { key: Schema.String } }, ({ key }) => inRegistry(opened(key)));

export function openDraft<M>(key: string, done: () => M): Command.Command<M, AtomRegistry.AtomRegistry> {
	return Open.make({ key }).pipe(Command.map(done));
}

export function changeDraft(key: string, change: (now: DraftText) => DraftText): UiAtom.Write {
	return Change.make({ change, key, opens: false });
}

export function addToDraft(key: string, change: (now: DraftText) => DraftText): UiAtom.Write {
	return Change.make({ change, key, opens: true });
}

export function clearDraft(key: string, sent: Pick<DraftText, "id" | "text">) {
	return changeDraft(key, ({ fills, id, text }) => {
		const rest = text.startsWith(sent.text) ? text.slice(sent.text.length).trimStart() : text;
		return written(id === sent.id ? "" : rest, fills);
	});
}
