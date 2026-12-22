import { expect, it } from "@effect/vitest";
import { Redacted, Schema } from "effect";
import { draftSecrets } from "#draftSecrets.ts";

const Secret = Schema.Redacted(Schema.String);
const Account = Schema.Struct({
	backup: Schema.NullOr(Schema.Struct({ label: Schema.String, pin: Secret })),
	codes: Schema.Array(Secret),
	devices: Schema.Array(Schema.Struct({ key: Secret, name: Schema.String })),
	name: Schema.String,
	password: Secret,
	recovery: Schema.optional(Secret),
	vault: Schema.Struct({ label: Schema.String, pin: Secret }),
});
const blank = Redacted.make("");
const starts = {
	backup: null,
	codes: [blank],
	devices: [{ key: blank, name: "Phone" }],
	name: "Ada",
	password: blank,
	vault: { label: "Home", pin: blank },
};
const typed = Redacted.make("hunter2");

it("a draft leaves out a secret wherever the schema declares one, and gives each its starting value back", () => {
	const secrets = draftSecrets(Account, starts);
	const stored = secrets.omit({
		backup: { label: "Drawer", pin: typed },
		codes: [typed],
		devices: [{ key: typed, name: "Laptop" }],
		name: "Grace",
		password: typed,
		recovery: typed,
		vault: { label: "Office", pin: typed },
	});

	expect(stored).toStrictEqual({
		backup: { label: "Drawer" },
		codes: [undefined],
		devices: [{ name: "Laptop" }],
		name: "Grace",
		vault: { label: "Office" },
	});
	expect(secrets.restore(stored)).toStrictEqual({
		backup: { label: "Drawer" },
		codes: [blank],
		devices: [{ key: blank, name: "Laptop" }],
		name: "Grace",
		password: blank,
		vault: { label: "Office", pin: blank },
	});
	expect(secrets.edited(["name", "password", "recovery"])).toStrictEqual(["name"]);
});
