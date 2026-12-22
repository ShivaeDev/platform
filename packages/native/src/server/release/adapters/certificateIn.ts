import { X509Certificate } from "node:crypto";
import { Effect } from "effect";
import { ReleaseFailed } from "#server/release/Failed.ts";

// The fingerprint of the first certificate in the text, as keytool prints it.
export function certificateIn(text: string) {
	return Effect.try({
		catch: () => new ReleaseFailed({ message: "keytool printed no certificate" }),
		try: () => new X509Certificate(text.slice(text.indexOf("-----BEGIN CERTIFICATE-----"))).fingerprint256,
	});
}
