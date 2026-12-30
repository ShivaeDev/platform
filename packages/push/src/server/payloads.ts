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

// Under its own key and without a placeholder, so an installed app from before withdrawals shows nothing for it.
export function fcmWithdrawal(sealed: string) {
	return { w: sealed };
}

export function fcmMessage(token: string, data: Readonly<Record<string, string>>, secondsLeft?: number) {
	const android = secondsLeft === undefined ? { priority: "high" } : { priority: "high", ttl: `${secondsLeft}s` };
	return { message: { android, data, token } };
}

function bytes(value: unknown) {
	return new TextEncoder().encode(JSON.stringify(value)).length;
}

// APNs counts the whole JSON body and FCM the data it carries; a message must fit both, because the owner's devices may be either.
export function payloadBytes(sealedLength: number, placeholder: Placeholder) {
	const sealed = "A".repeat(sealedLength);
	return Math.max(bytes(apnsPayload(sealed, placeholder)), bytes(fcmData(sealed, placeholder)));
}
