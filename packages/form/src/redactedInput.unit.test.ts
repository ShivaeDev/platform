import { expect, it } from "@effect/vitest";
import { Redacted, Schema } from "effect";
import { inputBinding } from "#redactedInput.ts";

const Fields = Schema.Struct({
	name: Schema.String,
	recovery: Schema.optional(Schema.Redacted(Schema.String)),
	vault: Schema.Struct({ pin: Schema.Redacted(Schema.String, { label: "pin" }) }),
});

it("an input edits the plain text of a secret, also of a nested or an optional one, and the form keeps the schema's label", () => {
	const pin = inputBinding<Redacted.Redacted<string>>(Fields, ["vault", "pin"]);
	expect(pin.fromInput("4711")).toStrictEqual(Redacted.make("4711", { label: "pin" }));
	expect(String(pin.fromInput("4711"))).toBe("<redacted:pin>");
	expect(pin.toInput(Redacted.make("4711", { label: "pin" }))).toBe("4711");

	const recovery = inputBinding<Redacted.Redacted<string> | undefined>(Fields, ["recovery"]);
	expect(recovery.fromInput("r3c0very")).toStrictEqual(Redacted.make("r3c0very"));
	expect(recovery.toInput(undefined)).toBeUndefined();
	expect(recovery.fromInput(undefined)).toBeUndefined();

	const name = inputBinding<string>(Fields, ["name"]);
	expect(name.toInput(name.fromInput("Ada"))).toBe("Ada");
});
