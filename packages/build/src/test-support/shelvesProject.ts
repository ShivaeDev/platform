import { moduleWith } from "#test/moduleWith.ts";

// The locks model has an encrypted field, so the Layer of its repository loads the column key.
export const shelvesProject: Readonly<Record<string, string>> = {
	...moduleWith("shelves", {
		operations: {
			count: "return yield* (yield* ShelfRepository).count();",
			locks: "return yield* (yield* LockRepository).count();",
		},
		preamble: `import { LockRepository, ShelfRepository } from "#modules/shelves/repositories.ts";
`,
		wire: "generated",
	}),
	"src/modules/shelves/repositories.ts": `import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { encrypted } from "@shivaedev/sql/encrypted.ts";

class Lock extends Model.Class<Lock>("Lock")({ combination: encrypted(Schema.String), id: Schema.Number }) {}
class Shelf extends Model.Class<Shelf>("Shelf")({ id: Schema.Number, label: Schema.String }) {}

export const LockRepository = defineRepository(Lock, { table: "locks" });
export const ShelfRepository = defineRepository(Shelf, { table: "shelves" });
`,
};
