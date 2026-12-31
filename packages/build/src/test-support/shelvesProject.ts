import { moduleWith } from "#test/moduleWith.ts";

// Views that build their repositories as they read, the way an application reaches a repository without a service of its own;
// the locks model has an encrypted field, so building its repository loads the column key.
export const shelvesProject: Readonly<Record<string, string>> = {
	...moduleWith("shelves", {
		operations: {
			count: 'return yield* (yield* makeRepository(Shelf, { tableName: "shelves" })).count();',
			locks: 'return yield* (yield* makeRepository(Lock, { tableName: "locks" })).count();',
		},
		preamble: `import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Lock } from "#modules/shelves/lock.ts";
import { Shelf } from "#modules/shelves/shelf.ts";
`,
		wire: "generated",
	}),
	"src/modules/shelves/lock.ts": `import { Schema } from "effect";
import { Model } from "effect/schema";
import { encrypted } from "@shivaedev/sql/encrypted.ts";

export class Lock extends Model.Class<Lock>("Lock")({ combination: encrypted(Schema.String), id: Schema.Number }) {}
`,
	"src/modules/shelves/shelf.ts": `import { Schema } from "effect";
import { Model } from "effect/schema";

export class Shelf extends Model.Class<Shelf>("Shelf")({ id: Schema.Number, label: Schema.String }) {}
`,
};
