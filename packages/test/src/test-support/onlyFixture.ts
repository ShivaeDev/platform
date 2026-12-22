import { bodyTesters } from "#test/bodyTesters.ts";
import { note } from "#test/lifecycleLog.ts";

for (const [name, tester] of bodyTesters) {
	tester(`${name} other`, () => note(`${name} other`));
	tester.only(`${name} only`, () => note(`${name} only`));
}
