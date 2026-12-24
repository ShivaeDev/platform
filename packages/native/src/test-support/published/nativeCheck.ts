import { constants, createDecipheriv, createHash, createPublicKey, publicDecrypt } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import type { PageRelease } from "#feed/PageRelease.ts";

const PLUGIN = path.dirname(createRequire(import.meta.url).resolve("@capgo/capacitor-updater/package.json"));
const CIPHER = readFileSync(path.join(PLUGIN, "android/src/main/java/ee/forgr/capacitor_updater/CryptoCipher.java"), "utf8");

// A phone refuses every update whose signed part has another length, and a new major version of the plugin may change it.
const { bytes: wanted } = /SIGNED_CHECKSUM_PAYLOAD_BYTES = (?<bytes>\d+);/u.exec(CIPHER)?.groups ?? {};

function sha256(bytes: Uint8Array): Buffer {
	return createHash("sha256").update(bytes).digest();
}

// What the updater's plugin does in native code before it unpacks an archive, on Android in CryptoCipher.java and on iOS in
// CryptoCipher.swift: it recovers the AES key and both SHA-256 with the public key, compares the encrypted archive with the second one,
// decrypts it and compares the result with the first.
export function nativeCheck(sealed: Uint8Array, { checksum, sessionKey }: PageRelease, publicKey: string): Uint8Array<ArrayBuffer> {
	const key = createPublicKey({ format: "der", key: Buffer.from(publicKey, "base64"), type: "spki" });
	function open(block: Buffer): Buffer {
		return publicDecrypt({ key, padding: constants.RSA_PKCS1_PADDING }, block);
	}
	const signed = open(Buffer.from(checksum, "hex"));
	if (signed.length !== Number(wanted)) {
		throw new Error(`The checksum signs ${signed.length} bytes and the plugin wants ${wanted}`);
	}
	const [iv = "", sealedKey = ""] = sessionKey.split(":");
	const decipher = createDecipheriv("aes-128-cbc", open(Buffer.from(sealedKey, "base64")), Buffer.from(iv, "base64"));
	const archive = Buffer.concat([decipher.update(sealed), decipher.final()]);
	if (!signed.equals(Buffer.concat([sha256(archive), sha256(sealed)]))) {
		throw new Error("Checksum failed");
	}
	return Uint8Array.from(archive);
}
