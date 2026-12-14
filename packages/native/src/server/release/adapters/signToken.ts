import { createPrivateKey, sign } from "node:crypto";
import { Data, Effect, Redacted } from "effect";

export class UnreadableKey extends Data.TaggedError("UnreadableKey") {}

type Claims = Readonly<Record<string, number | string>>;

const KEYS = { "ES256": "ec", "RS256": "rsa" } as const;

function encoded(value: Claims): string {
	return Buffer.from(JSON.stringify(value)).toString("base64url");
}

// A signed token that a store accepts in place of a login. The cause of a failure is dropped, because Node may quote the key in it.
export function signToken(algorithm: keyof typeof KEYS, privateKey: Redacted.Redacted, header: Claims, claims: Claims) {
	return Effect.try({
		catch: () => new UnreadableKey(),
		try: () => {
			const key = createPrivateKey(Redacted.value(privateKey));
			if (key.asymmetricKeyType !== KEYS[algorithm]) {
				throw new UnreadableKey();
			}
			const content = `${encoded({ ...header, alg: algorithm, typ: "JWT" })}.${encoded(claims)}`;
			const signature = sign("sha256", Buffer.from(content), { dsaEncoding: "ieee-p1363", key });
			return Redacted.make(`${content}.${signature.toString("base64url")}`);
		},
	});
}
