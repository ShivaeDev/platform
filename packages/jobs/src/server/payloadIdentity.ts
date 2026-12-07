import { DateTime, Effect } from "effect";
import { Digest } from "effect/crypto";

// A DateTime contributes its instant in ISO 8601 UTC, so equal instants share a key whatever their zone or construction.
function partValue(value: unknown): readonly [string, string] {
	return DateTime.isDateTime(value) ? ["DateTime", DateTime.formatIso(value)] : [typeof value, String(value)];
}

export function payloadKey(parts: readonly string[], payload: object): string {
	return JSON.stringify(parts.map((part) => [part, ...partValue(Reflect.get(payload, part))]));
}

// The id is a UUID v8 built from SHA-256, so the same payload maps to the same job across processes and releases.
export const payloadJobId = Effect.fnUntraced(function* (queue: string, parts: readonly string[], payload: object) {
	const digest = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
	const bytes = (yield* digest.digest(Digest.sha256, new TextEncoder().encode(JSON.stringify([queue, payloadKey(parts, payload)])))).subarray(0, 16);
	bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x80;
	bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
	const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
	return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
});
