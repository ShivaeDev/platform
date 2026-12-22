import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserOrigins, environment, mount } from "#test/better-auth/mount.ts";

const PUBLIC_HOST = "api.example.test";
const SIBLING = "https://app.example.test";

mount.it(
	"with PUBLIC_URL, a listed frontend signs up beside the public origin, and any other origin is refused",
	[environment({ "PUBLIC_URL": `https://${PUBLIC_HOST}` }), browserOrigins([SIBLING])],
	function* ({ signUp }) {
		yield* outcomes([
			["an unlisted origin", () => signUp("https://other.example.test", PUBLIC_HOST), "forbidden"],
			["the listed frontend", () => signUp(SIBLING, PUBLIC_HOST), "accepted"],
		]);
	},
);
