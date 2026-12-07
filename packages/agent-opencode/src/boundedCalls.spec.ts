import { expect } from "@effect/vitest";
import { openCode, oversizedCatalogue, stalledCatalogue } from "#test/opencodeStory.ts";

openCode.it(
	"a model listing the server never answers fails as unavailable after a minute",
	[stalledCatalogue],
	function* ({ aMinutePasses, listModelsInFlight, request }) {
		yield* listModelsInFlight();
		expect(yield* request()).toMatchObject({ method: "GET", path: "/config/providers" });

		const outcome = yield* aMinutePasses();

		expect(outcome).toStrictEqual({ message: "GET /config/providers got no answer within 60 seconds", outcome: "backend unavailable" });
	},
);

openCode.it("a model catalogue larger than 8 MiB fails as a protocol failure", [oversizedCatalogue], function* ({ listModels }) {
	const outcome = yield* listModels();

	expect(outcome).toStrictEqual({ message: "GET /config/providers answered with more than 8 MiB", outcome: "protocol failure" });
});
