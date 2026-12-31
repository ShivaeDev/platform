import { Arbitrary, Effect, Schema } from "effect";
import { expect, it } from "vitest";
import { redactBrowserText } from "#redactBrowserText.ts";
import { isSensitiveKey, redactText } from "#sensitive.ts";

const SECRET = "Zq7Secret9xK";

const carriers: readonly (readonly [name: string, carry: (key: string) => string])[] = [
	["a bearer token without its header", () => `Bearer ${SECRET}`],
	["a header", () => `Authorization: Bearer ${SECRET}`],
	["a header with another scheme", () => `authorization: Digest ${SECRET}`],
	["a password in an address", () => `postgres://app:${SECRET}@db.example/notes`],
	["a query", (key) => `https://notes.example/callback?page=1&${key}=${SECRET}`],
	["a quoted value", (key) => `${key}: 'two ${SECRET}'`],
	["a sentence about it", (key) => `Invalid bearer ${key}: ${SECRET}`],
	["a value", (key) => `${key}=${SECRET}`],
	["JSON", (key) => JSON.stringify({ [key]: `a "b" ${SECRET}` })],
	["JSON inside a JSON text", (key) => JSON.stringify(JSON.stringify({ [key]: SECRET }))],
];
const words = Arbitrary.schema(Schema.Literals([..."\n\"'\\`{}[,;:=&?#@é", "//", "%20", "$1", "Expected", "got", "name="]));
const surroundings = Arbitrary.array(words, { maxLength: 6 }).pipe(Arbitrary.map((chosen) => chosen.join(" ")));
const texts = Arbitrary.all({
	after: surroundings,
	before: surroundings,
	key: Arbitrary.schema(Schema.Literals(["password", "apiKey", "access_token", "client-secret", "DB_PASSWORD", "x-session-id", "pin"])),
});

it.each(carriers)("%s never shows its secret, whatever stands around it", (_name, carry) => {
	const hidden = Arbitrary.checkEffect(
		texts,
		({ after, before, key }) => {
			const text = `${before} ${carry(key)} ${after}`;
			return ![redactText(text, isSensitiveKey), redactBrowserText(text)].some((shown) => shown.includes(SECRET));
		},
		{ runs: 1000, seed: 1 },
	);
	expect(Arbitrary.formatCheckFailure(Effect.runSync(hidden))).toBeUndefined();
});
