import { Effect, Layer, Redacted, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { formStories } from "#test/formStories.ts";

const runtime = Atom.runtime(Layer.empty);
const none = { support: () => undefined, verbs: () => ({}) };

export const stock = formStories(() => Schema.Struct({ name: Schema.String, quantity: Schema.String }), {
	...none,
	config: () => ({ initialValues: { name: "Printer paper", quantity: "300" }, onSubmit: Effect.succeed, runtime }),
});

export const notes = formStories(() => Schema.Struct({ name: Schema.String, note: Schema.optionalKey(Schema.String) }), {
	...none,
	config: () => ({ initialValues: { name: "First" }, onSubmit: Effect.succeed, runtime }),
	verbs: (driver) => ({ notePresent: () => Effect.sync(() => Object.hasOwn(driver.current().values.value, "note")) }),
});

export function noteRemoved() {
	return notes.step("the note is removed", (driver) => {
		driver.current().omit("note");
	});
}

export const lines = formStories(() => Schema.Struct({ lines: Schema.Array(Schema.Struct({ id: Schema.String })), name: Schema.String }), {
	...none,
	config: () => ({ initialValues: { lines: [{ id: "old" }], name: "First" }, onSubmit: Effect.succeed, runtime }),
});

export const payloads = formStories(() => Schema.Struct({ payload: Schema.Unknown }), {
	...none,
	config: () => ({ initialValues: { payload: "First" }, onSubmit: Effect.succeed, runtime }),
});

export const unstorable: { self?: object } = {};
unstorable.self = unstorable;

export function revealed(value: unknown) {
	return Redacted.isRedacted(value) ? Redacted.value(value) : value;
}

function secretsOf(values: unknown) {
	if (typeof values !== "object" || values === null || !("password" in values) || !("vault" in values)) {
		return values;
	}
	const vault = values.vault;
	return { password: revealed(values.password), pin: typeof vault === "object" && vault !== null && "pin" in vault ? revealed(vault.pin) : vault };
}

export function sentSecrets(received: readonly unknown[]) {
	return received.map(secretsOf);
}

export const secretsInitial = { name: "First", password: Redacted.make(""), vault: { label: "Home", pin: Redacted.make("") } };

export const secrets = formStories(
	() =>
		Schema.Struct({
			name: Schema.String,
			password: Schema.Redacted(Schema.String),
			vault: Schema.Struct({ label: Schema.String, pin: Schema.Redacted(Schema.String) }),
		}),
	{
		...none,
		config: () => ({ initialValues: secretsInitial, onSubmit: Effect.succeed, runtime }),
		verbs: (driver) => ({
			secretsHeld: () => Effect.sync(() => secretsOf(driver.current().values.value)),
		}),
	},
);
