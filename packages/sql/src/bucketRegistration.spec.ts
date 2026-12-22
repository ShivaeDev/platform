import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { bucketRegistration } from "#test/bucketRegistration.ts";

const REFUSED = "dies with BucketRegistrationError: Bucket registration for bucket_registration:";

bucketRegistration.it("a repository whose lists its collection cannot announce is refused when it is built", [], function* ({ register }) {
	yield* outcomes([
		["a boolean list", () => register("a boolean list"), `${REFUSED} fields ["value"] must decode to strings, numbers or absent values`],
		[
			"a pair with a boolean",
			() => register("a pair with a boolean"),
			`${REFUSED} tuple columns ["pair.flag"] must be model fields that decode to strings, numbers or absent values`,
		],
		[
			"a pair with a missing field",
			() => register("a pair with a missing field"),
			`${REFUSED} tuple columns ["pair.missing"] must be model fields that decode to strings, numbers or absent values`,
		],
		[
			"a collection with another list",
			() => register("a collection with another list"),
			`${REFUSED} collection bucket fields ["title"] must equal model bucket fields ["ownerId"]`,
		],
		[
			"no collection",
			() => register("no collection"),
			`${REFUSED} model bucket fields ["ownerId"] need the repository's collection option in place of tableName: a collection named "bucket_registration" with exactly those bucket fields`,
		],
	]);
});
