import { tokenlessPath } from "#tokenlessPath.ts";

// Discord paces each interaction's callback on its own and outside the bot's global limit, because Discord gives the bot three seconds to answer it.
const MAJOR = new Set(["channels", "guilds", "interactions", "webhooks"]);

export function routeKey(method: string, path: string) {
	const parts = tokenlessPath(path).split("/");
	const [, resource = "", identifier = ""] = parts;
	const route = parts.map((part, index) => {
		if (index === 2 && MAJOR.has(resource)) {
			return ":major";
		}
		return /^\d+$/u.test(part) ? ":id" : part;
	});
	return { global: resource !== "interactions", major: MAJOR.has(resource) ? identifier : "", route: `${method} ${route.join("/")}` };
}
