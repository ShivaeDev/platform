import { longestStandingPayload } from "#server/standingPayloads.ts";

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

export function fcmMessage(token: string, sealed: string, placeholder: Placeholder, ttl?: number) {
	const android = ttl === undefined ? { priority: "high" } : { priority: "high", ttl: `${ttl}s` };
	return { message: { android, data: fcmData(sealed, placeholder), token } };
}

// Each under its own key and without a placeholder, so an installed app that knows no withdrawal or update shows nothing for it. Google slows down an app
// whose messages of high priority show nothing.
export function fcmQuiet(token: string, data: { readonly u: string } | { readonly w: string }) {
	return { message: { android: { priority: "normal" }, data, token } };
}

function bytes(value: unknown) {
	return new TextEncoder().encode(JSON.stringify(value)).length;
}

// APNs counts the whole JSON body and FCM the data it carries; a message must fit both, because the owner's devices may be either.
export function payloadBytes(sealedLength: number, placeholder: Placeholder, stays: boolean) {
	const sealed = "A".repeat(sealedLength);
	const standing = stays ? bytes(longestStandingPayload(sealed, placeholder)) : 0;
	return Math.max(bytes(apnsPayload(sealed, placeholder)), bytes(fcmData(sealed, placeholder)), standing);
}
