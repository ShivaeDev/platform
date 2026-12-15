import { constants, createDecipheriv, createHash, createPublicKey, publicDecrypt } from "node:crypto";
import type { PageRelease } from "#feed/PageRelease.ts";

// What the updater's plugin does in native code before it unpacks an archive, on Android in CryptoCipher.java and on iOS in
// CryptoCipher.swift: it recovers the AES key and the SHA-256 with the public key, decrypts the archive and compares the hashes.
export function nativeCheck(sealed: Uint8Array, { checksum, sessionKey }: PageRelease, publicKey: string): Uint8Array<ArrayBuffer> {
	const key = createPublicKey({ format: "der", key: Buffer.from(publicKey, "base64"), type: "spki" });
	function open(block: Buffer): Buffer {
		return publicDecrypt({ key, padding: constants.RSA_PKCS1_PADDING }, block);
	}
	const [iv = "", sealedKey = ""] = sessionKey.split(":");
	const decipher = createDecipheriv("aes-128-cbc", open(Buffer.from(sealedKey, "base64")), Buffer.from(iv, "base64"));
	const archive = Buffer.concat([decipher.update(sealed), decipher.final()]);
	const expected = open(Buffer.from(checksum, "hex")).toString("hex");
	if (createHash("sha256").update(archive).digest("hex") !== expected) {
		throw new Error("Checksum failed");
	}
	return Uint8Array.from(archive);
}
