import { moduleWith } from "#test/moduleWith.ts";

// A raw SQL read decoded with an exported Schema class that marks pulse sensitive, returned inside an object and an array.
export const readingsProject: Readonly<Record<string, string>> = {
	...moduleWith("readings", {
		operations: {
			latest: `const history = yield* Effect.orDie(readSql(Reading)\`select day, pulse from readings order by day\`);
		return { history, latest: history[0] ?? new Reading({ day: "today", pulse: 0 }) };`,
		},
		preamble: `import { Effect } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { Reading } from "#modules/readings/reading.ts";
`,
		wire: "generated",
	}),
	"src/modules/readings/reading.ts": `import { Schema } from "effect";

export class Reading extends Schema.Class<Reading>("Reading")({ day: Schema.String, pulse: Schema.Number.annotate({ sensitive: true }) }) {}
`,
};
