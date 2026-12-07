import { writeFiles } from "#test/fixtureProject.ts";
import { generator } from "#test/generator.ts";

// Views that build their repositories as they read, the way an application reaches a repository without a service of its own;
// the locks model has an encrypted field, so building its repository loads the column key.
const SHELVES_PROJECT: Readonly<Record<string, string>> = {
	"src/modules/shelves/count.ts": `import { query } from "@shivaedev/contract/operation.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Shelf } from "#modules/shelves/shelf.ts";

export const Count = query("count", {
	*run() {
		const shelves = yield* makeRepository(Shelf, { tableName: "shelves" });
		return yield* shelves.count();
	},
});
`,
	"src/modules/shelves/lock.ts": `import { Schema } from "effect";
import { Model } from "effect/schema";
import { encrypted } from "@shivaedev/sql/encrypted.ts";

export class Lock extends Model.Class<Lock>("Lock")({ combination: encrypted(Schema.String), id: Schema.Number }) {}
`,
	"src/modules/shelves/locks.ts": `import { query } from "@shivaedev/contract/operation.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { Lock } from "#modules/shelves/lock.ts";

export const Locks = query("locks", {
	*run() {
		const locks = yield* makeRepository(Lock, { tableName: "locks" });
		return yield* locks.count();
	},
});
`,
	"src/modules/shelves/shelf.ts": `import { Schema } from "effect";
import { Model } from "effect/schema";

export class Shelf extends Model.Class<Shelf>("Shelf")({ id: Schema.Number, label: Schema.String }) {}
`,
	"src/modules/shelves/shelves.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { shelvesWire } from "#generated/modules/shelves/shelves.ts";
import { Count } from "#modules/shelves/count.ts";
import { Locks } from "#modules/shelves/locks.ts";

export const Shelves = defineModule({
	name: "shelves",
	operations: [Count, Locks],
	wire: shelvesWire,
});
`,
};

export function shelvesProject() {
	return generator.trait(
		"project",
		"the project has the shelves module, whose count and locks queries build the shelves and the encrypted locks repositories as they read",
		(engine) => writeFiles(engine.root, SHELVES_PROJECT),
	);
}
