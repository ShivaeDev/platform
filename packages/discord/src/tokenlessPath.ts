// Webhook and interaction paths carry their token as the third segment; it is a credential, so labels and route keys leave it out.
const TOKENED = new Set(["interactions", "webhooks"]);

export function tokenlessPath(path: string) {
	const parts = path.split("?")[0]?.split("/") ?? [];
	return TOKENED.has(parts[1] ?? "") && parts[3] !== undefined ? parts.with(3, ":token").join("/") : parts.join("/");
}
