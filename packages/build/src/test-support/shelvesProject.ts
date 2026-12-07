import { writeFiles } from "#test/fixtureProject.ts";
import { generator } from "#test/generator.ts";

// A view that builds its repository as it reads, the way an application reaches a repository without a service of its own.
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
	"src/modules/shelves/shelf.ts": `import { Schema } from "effect";
import { Model } from "effect/schema";

export class Shelf extends Model.Class<Shelf>("Shelf")({ id: Schema.Number, label: Schema.String }) {}
`,
	"src/modules/shelves/shelves.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { shelvesWire } from "#generated/modules/shelves/shelves.ts";
import { Count } from "#modules/shelves/count.ts";

export const Shelves = defineModule({
	name: "shelves",
	operations: [Count],
	wire: shelvesWire,
});
`,
};

export function shelvesProject() {
	return generator.trait("project", "the project has the shelves module, whose count query builds the shelves repository as it reads", (engine) =>
		writeFiles(engine.root, SHELVES_PROJECT),
	);
}
