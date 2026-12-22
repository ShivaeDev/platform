import { expect, it } from "@effect/vitest";
import { Redacted, Schema } from "effect";
import { draftSecrets } from "#draftSecrets.ts";

const Secret = Schema.Redacted(Schema.String);
const Account = Schema.Struct({
	answer: Secret,
	backup: Schema.NullOr(Schema.Struct({ label: Schema.String, number: Secret })),
	codes: Schema.Array(Secret),
	devices: Schema.Array(Schema.Struct({ key: Secret, name: Schema.String })),
	name: Schema.String,
	recovery: Schema.optional(Secret),
	vault: Schema.Struct({ label: Schema.String, number: Secret }),
});
const blank = Redacted.make("");
const starts = {
	answer: blank,
	backup: null,
	codes: [blank],
	devices: [{ key: blank, name: "Phone" }],
	name: "Ada",
	vault: { label: "Home", number: blank },
};
const typed = Redacted.make("hunter2");

it("a draft leaves out a secret wherever the schema declares one, and gives each its starting value back", () => {
	const secrets = draftSecrets(Account, starts);
	const stored = secrets.omit({
		answer: typed,
		backup: { label: "Drawer", number: typed },
		codes: [typed],
		devices: [{ key: typed, name: "Laptop" }],
		name: "Grace",
		recovery: typed,
		vault: { label: "Office", number: typed },
	});

	expect(stored).toStrictEqual({
		backup: { label: "Drawer" },
		codes: [undefined],
		devices: [{ name: "Laptop" }],
		name: "Grace",
		vault: { label: "Office" },
	});
	expect(secrets.restore(stored)).toStrictEqual({
		answer: blank,
		backup: { label: "Drawer" },
		codes: [blank],
		devices: [{ key: blank, name: "Laptop" }],
		name: "Grace",
		vault: { label: "Office", number: blank },
	});
	expect(secrets.edited(["name", "answer", "recovery"])).toStrictEqual(["name"]);
});

it("a secret that is declared as plain text is left out by its name, at any depth", () => {
	const Payment = Schema.Struct({
		by: Schema.Union([Schema.Struct({ cardNumber: Schema.String, owner: Schema.String }), Schema.Struct({ iban: Schema.String })]),
		currentPassword: Schema.String,
		extra: Schema.Record(Schema.String, Schema.String),
		people: Schema.Array(Schema.Struct({ accessToken: Schema.String, name: Schema.String })),
		pinned: Schema.Boolean,
	});
	const secrets = draftSecrets(Payment, {
		by: { cardNumber: "", owner: "" },
		currentPassword: "",
		extra: {},
		people: [{ accessToken: "", name: "" }],
		pinned: false,
	});
	const stored = secrets.omit({
		by: { cardNumber: "4111", owner: "Grace" },
		currentPassword: "hunter2",
		extra: { colour: "red", secret: "hunter2" },
		people: [{ accessToken: "hunter2", name: "Mary" }],
		pinned: true,
	});

	expect(stored).toStrictEqual({ by: { owner: "Grace" }, extra: { colour: "red" }, people: [{ name: "Mary" }], pinned: true });
	expect(secrets.restore(stored)).toStrictEqual({
		by: { cardNumber: "", owner: "Grace" },
		currentPassword: "",
		extra: { colour: "red" },
		people: [{ accessToken: "", name: "Mary" }],
		pinned: true,
	});
	expect(secrets.edited(["currentPassword", "pinned"])).toStrictEqual(["pinned"]);
});
