import { Redacted, Schema, SchemaIssue } from "effect";
import { expect, it } from "vitest";
import { redact, redactRecord, redactWire } from "#redact.ts";

const maskers = [
	["redact", redact],
	["redactWire", redactWire],
] as const;

it("names that hold a credential are masked whatever their casing or separator, and names that only look alike stay readable", () => {
	const secret = [
		"password",
		"passphrase",
		"clientSecret",
		"access_token",
		"authorization",
		"set-cookie",
		"apiKey",
		"accessKeyId",
		"credential",
		"private_key",
		"idJwt",
		"bearer",
		"webhookSignature",
		"session_id",
		"cardNumber",
		"accountNumber",
		"csrf",
		"x-xsrf",
		"OTPCode",
		"userPin",
		"cvv",
		"cvc",
		"ssn",
		"payoutIban",
		"session",
		"pan",
		"sig",
		"db.user",
		"db.user.name",
		"db.connection_string",
	];
	const visible = { accountName: "c", options: 1, panel: "a", pinboard: 2, pinned: true, sessions: 3, spinner: "a", topic: "b" };
	expect(redact({ ...Object.fromEntries(secret.map((key) => [key, `${key}-plaintext`])), ...visible })).toStrictEqual({
		...Object.fromEntries(secret.map((key) => [key, "<redacted>"])),
		...visible,
	});
});
it("a record loses what is under a secret name and keeps every key", () => {
	expect(redactRecord({ region: "north", session: undefined, token: 1234 })).toStrictEqual({
		region: "north",
		session: undefined,
		token: "<redacted>",
	});
});
it("long strings, large collections and binary data are summarised instead of walked", () => {
	const redacted = redact({
		buffer: new ArrayBuffer(16),
		items: Array.from({ length: 500 }, (_, index) => index),
		note: `${"a".repeat(2048)}${"b".repeat(952)}`,
		upload: new Uint8Array(4096),
		wide: Object.fromEntries(Array.from({ length: 500 }, (_, index) => [`k${index}`, index])),
	});
	expect(redacted).toMatchObject({
		buffer: "<ArrayBuffer 16 bytes>",
		note: `${"a".repeat(2048)}…<952 more chars>`,
		upload: "<Uint8Array 4096 bytes>",
	});
	expect(redacted).toMatchObject({ items: expect.arrayContaining(["<450 more items>"]) });
	expect(redacted).toMatchObject({ wide: expect.objectContaining({ "<truncated>": "450 more keys" }) });
});
it("cyclic payloads stop at the depth limit while nearby secrets are redacted", () => {
	const payload: {
		child?: unknown;
		password: string;
	} = { password: "cycle-secret" };
	payload.child = payload;
	let expected: unknown = "<truncated>";
	for (let depth = 0; depth < 8; depth += 1) {
		expected = { child: expected, password: "<redacted>" };
	}
	expect(redact(payload)).toStrictEqual(expected);
});

it.each([
	["redact", redact, "Error: <redacted>\n    at charge (/srv/charge.ts:1:1)"],
	["redactWire", redactWire, "<redacted>"],
] as const)(
	"%s keeps the public fields of an error inside a value and masks its sensitive message, also where the stack repeats it",
	(_name, mask, stack) => {
		const failure = Object.assign(new Error("private words"), { step: "charge" });
		failure.stack = "Error: private words\n    at charge (/srv/charge.ts:1:1)";
		expect(mask({ failure }, (key) => key === "message")).toStrictEqual({
			failure: { message: "<redacted>", name: "Error", stack, step: "charge" },
		});
	},
);
it("failure data for a client keeps every item, field, level and character that is not sensitive", () => {
	const deep = Array.from({ length: 20 }).reduce<unknown>((child) => ({ child }), "leaf");
	const data = {
		deep,
		items: Array.from({ length: 500 }, (_, index) => index),
		note: "public detail ".repeat(300),
		wide: Object.fromEntries(Array.from({ length: 500 }, (_, index) => [`k${index}`, index])),
	};
	expect(redactWire({ ...data, code: Redacted.make("private code"), password: "hunter2" })).toStrictEqual({
		...data,
		code: "<redacted>",
		password: "<redacted>",
	});
});

it.each(maskers)("%s masks native issue inputs without hiding application fields named input", (_name, mask) => {
	const issue = new SchemaIssue.InvalidType(Schema.Number.ast, "private note", { reportInput: true });
	expect(mask({ input: "public field", issue }, () => false)).toMatchObject({ input: "public field", issue: { input: "<redacted>" } });
});
