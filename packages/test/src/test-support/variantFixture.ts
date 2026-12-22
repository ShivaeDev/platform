import { Effect } from "effect";
import { bodyTesters } from "#test/bodyTesters.ts";
import { note } from "#test/lifecycleLog.ts";

for (const [name, tester] of bodyTesters) {
	tester.fails(`${name} fails`, () => Effect.andThen(note(`${name} fails`), Effect.fail("the expected failure")));
	tester.skip(`${name} skip`, () => note(`${name} skip`));
	tester.runIf({ configured: true, requirement: "set nothing, since it is met" })(`${name} runIf met`, () => note(`${name} runIf met`));
	tester.runIf({ configured: false, requirement: "set VARIANT_TEST_URL to run it" })(`${name} runIf unmet`, () => note(`${name} runIf unmet`));
}
