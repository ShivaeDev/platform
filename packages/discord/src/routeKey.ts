import { tokenlessPath } from "#tokenlessPath.ts";

const MAJOR = new Set(["channels", "guilds", "webhooks"]);

export function routeKey(method: string, path: string) {
	const parts = tokenlessPath(path).split("/");
	const [, resource = "", identifier = ""] = parts;
	const route = parts.map((part, index) => {
		if (index === 2 && MAJOR.has(resource)) {
			return ":major";
		}
		return /^\d+$/u.test(part) ? ":id" : part;
	});
	return { major: MAJOR.has(resource) ? identifier : "", route: `${method} ${route.join("/")}` };
}
