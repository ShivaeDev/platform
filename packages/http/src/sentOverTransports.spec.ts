import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { transportPromotions } from "#test/http-client/transportPromotions.ts";

for (const transport of ["fetch", "node"] as const) {
	const { bodyWithheld, kit, redirectedToLogin } = transportPromotions(transport);

	kit.it(
		"a promotion redirected to a login page fails with status 302, and the page is not requested",
		[redirectedToLogin],
		function* ({ promotes, requests }) {
			yield* outcomes([
				["promotion", promotes, "status 302"],
				["requests", requests, ["POST /promotions"]],
			]);
		},
	);

	kit.it(
		"a promotion succeeds and lets go of the connection while the outside API still withholds the answer's body",
		[bodyWithheld],
		function* ({ abandonedPromotion, promotes }) {
			yield* outcomes([
				["promotion", promotes, "sent"],
				["connection", abandonedPromotion, "POST /promotions"],
			]);
		},
	);
}
