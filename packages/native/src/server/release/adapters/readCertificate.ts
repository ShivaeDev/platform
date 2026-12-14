import { X509Certificate } from "node:crypto";
import { Effect, Option } from "effect";

export interface Certificate {
	readonly expiresAt: number;
	readonly fingerprint: string;
	readonly rsaBits: number;
}

// The first certificate in the text, as keytool prints it, or none when the text holds none.
export function readCertificate(text: string) {
	return Effect.option(
		Effect.try(() => {
			const certificate = new X509Certificate(text.slice(text.indexOf("-----BEGIN CERTIFICATE-----")));
			const { asymmetricKeyDetails, asymmetricKeyType } = certificate.publicKey;
			return {
				expiresAt: Date.parse(certificate.validTo),
				fingerprint: certificate.fingerprint256,
				rsaBits: asymmetricKeyType === "rsa" ? (asymmetricKeyDetails?.modulusLength ?? 0) : 0,
			} satisfies Certificate;
		}),
	).pipe(Effect.map(Option.filter(({ expiresAt }) => !Number.isNaN(expiresAt))));
}
