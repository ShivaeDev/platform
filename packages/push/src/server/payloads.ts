export interface Placeholder {
	readonly body: string;
	readonly title: string;
}

export function apnsPayload(sealed: string, placeholder: Placeholder) {
	return { aps: { alert: { body: placeholder.body, title: placeholder.title }, "mutable-content": 1, sound: "default" }, s: sealed };
}

export function fcmData(sealed: string, placeholder: Placeholder) {
	return { pb: placeholder.body, pt: placeholder.title, s: sealed };
}

// ttl is the seconds left of the message's lifetime; without one FCM keeps the message as long as it keeps any.
export function fcmMessage(token: string, sealed: string, placeholder: Placeholder, ttl?: number) {
	const android = ttl === undefined ? { priority: "high" } : { priority: "high", ttl: `${ttl}s` };
	return { message: { android, data: fcmData(sealed, placeholder), token } };
}

function bytes(value: unknown) {
	return new TextEncoder().encode(JSON.stringify(value)).length;
}

// APNs counts the whole JSON body and FCM the data it carries; a message must fit both, because the owner's devices may be either.
export function payloadBytes(sealedLength: number, placeholder: Placeholder) {
	const sealed = "A".repeat(sealedLength);
	return Math.max(bytes(apnsPayload(sealed, placeholder)), bytes(fcmData(sealed, placeholder)));
}
