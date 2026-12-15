import { constants, createCipheriv, createHmac, createPrivateKey, type KeyObject, privateEncrypt } from "node:crypto";
import { Data, Effect, Redacted } from "effect";

export class UnsealableKey extends Data.TaggedError("UnsealableKey") {}

const RSA_BITS = 2048;
const AES_BYTES = 16;

function signedBlock(key: KeyObject, data: Uint8Array): Buffer {
	return privateEncrypt({ key, padding: constants.RSA_PKCS1_PADDING }, data);
}

// What the updater's plugin needs before its native code installs an archive: the archive encrypted, the AES key and the archive's SHA-256
// each in a block that only the private key can make. A page script that hands the plugin an archive of its own has neither block.
// The key and the IV come from the private key and the page, so the same page always makes the same file and a host or a cache that still
// holds an earlier one serves what the release names. The cause of a failure is dropped, because Node may quote the key in it.
export function sealArchive(archive: Uint8Array, sha256: string, pem: Redacted.Redacted) {
	return Effect.try({
		catch: () => new UnsealableKey(),
		try: () => {
			const key = createPrivateKey(Redacted.value(pem));
			if (key.asymmetricKeyType !== "rsa" || key.asymmetricKeyDetails?.modulusLength !== RSA_BITS) {
				throw new UnsealableKey();
			}
			const secret = createHmac("sha256", key.export({ format: "der", type: "pkcs8" }))
				.update(`shivaedev-native-update:${sha256}`)
				.digest();
			const aesKey = secret.subarray(0, AES_BYTES);
			const iv = secret.subarray(AES_BYTES);
			const cipher = createCipheriv("aes-128-cbc", aesKey, iv);
			return {
				bytes: new Uint8Array(Buffer.concat([cipher.update(archive), cipher.final()])),
				checksum: signedBlock(key, Buffer.from(sha256, "hex")).toString("hex"),
				sessionKey: `${iv.toString("base64")}:${signedBlock(key, aesKey).toString("base64")}`,
			};
		},
	});
}
