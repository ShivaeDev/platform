import { expect, it } from "vitest";
import { sealedLength, sealedPlaintext } from "#server/seal.ts";
import { SEAL_VECTOR } from "#test/sealVector.ts";

it("the plaintext inside the seal is the message's JSON with its one-letter keys", () => {
	expect(new TextDecoder().decode(sealedPlaintext(SEAL_VECTOR.message))).toBe(SEAL_VECTOR.plaintext);
});

it("the sealed length of a plaintext is the length of its sealed text", () => {
	expect(sealedLength(SEAL_VECTOR.plaintext.length)).toBe(SEAL_VECTOR.sealed.length);
});
