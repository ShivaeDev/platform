import type { Effect } from "effect";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { storyKit } from "#server/storyKit.ts";
import { conditionalKit } from "#test/conditionalKit.ts";
import { mill } from "#test/mill.ts";

const { given, kit } = conditionalKit(postgresTestUrl("BAKERY_TEST_DATABASE_URL"));
const village = storyKit({ extends: [mill, kit], name: "village" });

function* body({ recordsBody }: { readonly recordsBody: () => Effect.Effect<void> }) {
	yield* recordsBody();
}

kit.it("bakes bread", given, body);
kit.it("bakes rolls", given, body);
village.it("joins the bakery", given, body);
