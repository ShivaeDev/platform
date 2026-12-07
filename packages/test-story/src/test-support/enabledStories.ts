import { Effect } from "effect";
import { conditionalKit, MET, UNMET } from "#test/conditionalKit.ts";

const { given, kit } = conditionalKit(MET);

function* body({ recordsBody }: { readonly recordsBody: () => Effect.Effect<void> }) {
	yield* recordsBody();
}

kit.it("plain", given, body);
kit.it.fails("fails", given, function* ({ recordsBody }) {
	yield* recordsBody();
	yield* Effect.fail("the story fails on purpose");
});
kit.it.skip("skip", given, body);
kit.it.runIf(MET)("runIf met", given, body);
kit.it.runIf(UNMET)("runIf unmet", given, body);
kit.it.skipIf(false)("skipIf false", given, body);
kit.it.skipIf(true)("skipIf true", given, body);
