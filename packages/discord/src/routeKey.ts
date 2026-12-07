const MAJOR = new Set(["channels", "guilds", "webhooks"]);
// Webhook and interaction tokens are credentials; route keys name limit buckets, so the token segment never enters one.
const TOKENED = new Set(["interactions", "webhooks"]);

export function routeKey(method: string, path: string) {
	const parts = path.split("?")[0]?.split("/") ?? [];
	const [, resource = "", identifier = ""] = parts;
	const route = parts.map((part, index) => {
		if (index === 2 && MAJOR.has(resource)) {
			return ":major";
		}
		if (index === 3 && TOKENED.has(resource)) {
			return ":token";
		}
		return /^\d+$/u.test(part) ? ":id" : part;
	});
	return { major: MAJOR.has(resource) ? identifier : "", route: `${method} ${route.join("/")}` };
}
