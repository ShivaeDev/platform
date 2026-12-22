import { generateKeyPairSync, verify } from "node:crypto";
import { Schema } from "effect";

export interface ProviderKeys {
	readonly apnsPrivateKey: string;
	readonly apnsPublicKey: string;
	readonly googlePrivateKey: string;
	readonly googlePublicKey: string;
}

export function providerKeys(): ProviderKeys {
	const apns = generateKeyPairSync("ec", {
		namedCurve: "P-256",
		privateKeyEncoding: { format: "pem", type: "pkcs8" },
		publicKeyEncoding: { format: "pem", type: "spki" },
	});
	const google = generateKeyPairSync("rsa", {
		modulusLength: 2048,
		privateKeyEncoding: { format: "pem", type: "pkcs8" },
		publicKeyEncoding: { format: "pem", type: "spki" },
	});
	return { apnsPrivateKey: apns.privateKey, apnsPublicKey: apns.publicKey, googlePrivateKey: google.privateKey, googlePublicKey: google.publicKey };
}

const Part = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));
const decodePart = Schema.decodeUnknownSync(Part);

// Reads a JWT the way APNs or Google does: its header and claims, and whether the provider's copy of the public key verifies it.
export function readJwt(token: string, publicKey: string) {
	const [header = "", claims = "", signature = ""] = token.split(".");
	const decoded = decodePart(Buffer.from(header, "base64url").toString());
	const data = Buffer.from(`${header}.${claims}`);
	const signed = Buffer.from(signature, "base64url");
	const verified =
		decoded.alg === "ES256"
			? verify("sha256", data, { dsaEncoding: "ieee-p1363", key: publicKey }, signed)
			: verify("sha256", data, publicKey, signed);
	return { claims: decodePart(Buffer.from(claims, "base64url").toString()), header: decoded, verified };
}
