export function whyRefused(cause: unknown, device: "camera" | "microphone", missing: string): string {
	if (navigator.mediaDevices === undefined) {
		return `The browser opens a ${device} only on a page with https, or on localhost.`;
	}
	const name = cause instanceof DOMException ? cause.name : "";
	if (name === "NotAllowedError") {
		return `The ${device} is not allowed here. Allow it in the settings of your browser or phone.`;
	}
	return name === "NotReadableError" ? `Something else uses the ${device}, such as a call.` : missing;
}
