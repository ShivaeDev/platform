import { isSaving } from "#opening/isSaving.ts";

// Nobody can say again what they said, so a tap beside it, a swipe or the key of the phone does not throw it away. Its cross and its own buttons do.
export function staysOpen(id: string, reason: string) {
	const recording = document.getElementById(id)?.querySelector(".kit-recording-ends");
	return isSaving(id) || (Boolean(recording) && reason !== "close-press");
}
