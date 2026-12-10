import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { clientIp, deployedBehindProxy, servedLocally } from "#test/better-auth/clientIp.ts";

for (const [where, trait] of [
	["a local host", servedLocally],
	["a host deployed behind its trusted proxy", deployedBehindProxy],
] as const) {
	clientIp.it(
		`a test-story visitor of ${where} passes identity's origin checks on Better Auth and WebSocket RPC with no headers of its own`,
		[trait],
		function* ({ sessionOfVisitor, visitorPings, visitorSignsIn, visitorSignsUp }) {
			yield* visitorSignsUp();

			yield* outcomes([
				["sign-in", () => visitorSignsIn(), 200],
				["the visitor's session", () => sessionOfVisitor(), "signed in as alice@example.test"],
				["WebSocket ping", () => visitorPings(), "pong"],
			]);
		},
	);
}
