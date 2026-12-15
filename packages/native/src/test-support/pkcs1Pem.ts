import { createPublicKey } from "node:crypto";

// The public key as Node writes it for the PKCS1 form, which the plugin reads.
export function pkcs1Pem(publicKey: string): string {
	const key = createPublicKey({ format: "der", key: Buffer.from(publicKey, "base64"), type: "spki" });
	return key.export({ format: "pem", type: "pkcs1" }).toString().trim();
}
