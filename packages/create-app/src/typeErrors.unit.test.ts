import { expect, it } from "vitest";
import { typeErrors } from "#typeErrors.ts";

it("shows a mistake once with its places, what is missing first and what follows from it last, without the script's name that pnpm puts in front", () => {
	const output = `. prepare: src/a.spec.ts(1,1): error TS7006: Parameter 'row' implicitly has an 'any' type.
. prepare: src/b.ts(2,1): error TS2769: No overload matches this call.
. prepare:   The last overload gave the following error.
. prepare:     Property 'of' does not exist.
. prepare: src/c.ts(3,1): error TS2305: Module '"@shivaedev/http/retries.ts"' has no exported member 'retried'.
src/c.ts(3,1): error TS2305: Module '"@shivaedev/http/retries.ts"' has no exported member 'retried'.
src/d.ts(4,1): error TS2305: Module '"@shivaedev/http/retries.ts"' has no exported member 'retried'.`;

	expect(typeErrors(output)).toBe(`Type errors (4), from the likeliest cause to what follows from it:
TS2305: Module '"@shivaedev/http/retries.ts"' has no exported member 'retried'.
  at src/c.ts:3, src/d.ts:4
TS2769: Property 'of' does not exist.
  at src/b.ts:2
Kinds of error left out because most follow from these: 1.`);
});
