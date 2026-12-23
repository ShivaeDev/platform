import type { Effect } from "effect";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { conditionalKit } from "#test/conditionalKit.ts";

const { given, kit } = conditionalKit(postgresTestUrl("BAKERY_TEST_DATABASE_URL"));

function* body({ recordsBody }: { readonly recordsBody: () => Effect.Effect<void> }) {
	yield* recordsBody();
}

kit.it("bakes bread", given, body);
kit.it("bakes rolls", given, body);
