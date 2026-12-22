import { expect, it } from "vitest";
import { apnsPayload, fcmData, payloadBytes } from "#server/payloads.ts";

function bytes(value: unknown) {
	return new TextEncoder().encode(JSON.stringify(value)).length;
}

it.each([
	{ body: "You have a new reminder", title: "Notes" },
	{ body: "Sie haben eine neue Erinnerung für später", title: "Notizen" },
])("the measured size of a payload with the placeholder $title is the larger of the APNs body and the FCM data in UTF-8 bytes", (placeholder) => {
	const sealed = "A".repeat(100);

	expect(payloadBytes(100, placeholder)).toBe(Math.max(bytes(apnsPayload(sealed, placeholder)), bytes(fcmData(sealed, placeholder))));
});
