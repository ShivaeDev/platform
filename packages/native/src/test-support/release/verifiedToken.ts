import { verify } from "node:crypto";

function decoded(part: string): Record<string, unknown> {
	const content: Record<string, unknown> = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
	return content;
}

// The content of a signed token as a store reads it, or undefined when the key did not sign it.
export function verifiedToken(
	token: string,
	publicKey: string,
): { readonly claims: Record<string, unknown>; readonly header: Record<string, unknown> } | undefined {
	const [header = "", claims = "", signature = ""] = token.split(".");
	const signed = verify(
		"sha256",
		Buffer.from(`${header}.${claims}`),
		{ dsaEncoding: "ieee-p1363", key: publicKey },
		Buffer.from(signature, "base64url"),
	);
	return signed ? { claims: decoded(claims), header: decoded(header) } : undefined;
}
