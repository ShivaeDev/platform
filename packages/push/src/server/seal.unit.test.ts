import { expect, it } from "vitest";
import { sealedLength, sealedPlaintext } from "#server/seal.ts";
import { SEAL_VECTOR } from "#test/sealVector.ts";

it("the sealed plaintext is the message's JSON with one-letter keys, and its length alone gives the length of the sealed text", () => {
	expect(new TextDecoder().decode(sealedPlaintext(SEAL_VECTOR.message))).toBe(SEAL_VECTOR.plaintext);
	expect(sealedLength(SEAL_VECTOR.plaintext.length)).toBe(SEAL_VECTOR.sealed.length);
});
