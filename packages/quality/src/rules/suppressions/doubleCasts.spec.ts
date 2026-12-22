import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { noDoubleCast } from "#rules/suppressions/noDoubleCast.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

const CASTS = {
	content: [
		"declare const value: string;",
		"export const asserted = value as unknown as Target; // reported",
		"export const loose = value as any as Target; // reported",
		"export const impossible = value as never as Target; // reported",
		"export const grouped = (value as unknown) as Target; // reported",
		"export const angled = <Target>(<unknown>value); // reported",
		"export const mixed = <Target>(value as any); // reported",
		"export const reversed = (<unknown>value) as Target; // reported",
		"export const chained = ( // reported",
		"	value as unknown as First // reported",
		") as unknown as Second;",
		"export const widened = value as unknown;",
		"export const narrowed = value as Target;",
		"export const literal = value as const;",
		"export const twice = value as Wide as Narrow;",
		"export const satisfied = (value as unknown) satisfies unknown;",
	].join("\n"),
	path: "src/casts.ts",
};

const MESSAGES = ["unknown", "any", "never", "unknown", "unknown", "any", "unknown", "unknown", "unknown"].map(
	(bridge) =>
		`Casts through "${bridge}" to reach a type the value does not have. Narrow the value with Predicate.hasProperty, or add the field to its Schema and decode it.`,
);

ruleStory.it(
	"suppressions/no-double-cast reports each cast through unknown, any or never at the line it starts, and accepts a single cast",
	[repositoryHas(CASTS)],
	function* ({ check, locations, messages }) {
		yield* check(noDoubleCast);

		yield* outcomes([
			["locations", () => locations(), markedLines(CASTS)],
			["messages", () => messages(), MESSAGES],
		]);
	},
);
