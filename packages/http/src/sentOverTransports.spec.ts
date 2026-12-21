import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bodyWithheld, redirectedToLogin, transportPromotions } from "#test/http-client/transportPromotions.ts";

for (const transport of ["fetch", "node"] as const) {
	const promotions = transportPromotions(transport);

	promotions.it(
		"a promotion redirected to a login page fails with status 302, and the page is not requested",
		[redirectedToLogin(promotions)],
		function* ({ promotes, requests }) {
			yield* outcomes([
				["promotion", promotes, "status 302"],
				["requests", requests, ["POST /promotions"]],
			]);
		},
	);

	promotions.it(
		"a promotion succeeds and lets go of the connection while the outside API still withholds the answer's body",
		[bodyWithheld(promotions)],
		function* ({ abandonedPromotion, promotes }) {
			yield* outcomes([
				["promotion", promotes, "sent"],
				["connection", abandonedPromotion, "POST /promotions"],
			]);
		},
	);
}
