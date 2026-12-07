// Operations of the refused module that return ids written as names and templates, which the wire carries only as the one schema
// the application exports for exactly that id.
export const REFUSED_IDS: Readonly<Record<string, string>> = {
	"src/modules/refused/idSchemas.ts": `import { Schema } from "effect";

export const BinId = Schema.Union([Schema.Literal("bin"), Schema.TemplateLiteral(["bin-", Schema.String])]);
export type BinId = typeof BinId.Type;

export const CrateId = Schema.Union([Schema.Literal("crate"), Schema.TemplateLiteral(["crate-", Schema.String])]);
export type CrateId = typeof CrateId.Type;

export const Crate = Schema.Union([Schema.Literal("crate"), Schema.TemplateLiteral(["crate-", Schema.String])]);
`,
	"src/modules/refused/ids.ts": `import { Effect } from "effect";
import { query } from "@shivaedev/contract/operation.ts";
import type { Shelf } from "#modules/refused/branded.ts";
import type { BinId, CrateId } from "#modules/refused/idSchemas.ts";

type DrawerId = "drawer" | \`drawer-\${string}\`;

type TagName = \`tag-\${string}\`;

export const ReturnsUnexportedId = query("returnsUnexportedId", {
	*run() {
		return yield* Effect.succeed<DrawerId>("drawer");
	},
});

export const ReturnsUnexportedTemplate = query("returnsUnexportedTemplate", {
	*run() {
		return yield* Effect.succeed<TagName>("tag-a");
	},
});

export const ReturnsTwiceExportedId = query("returnsTwiceExportedId", {
	*run() {
		return yield* Effect.succeed<CrateId>("crate");
	},
});

export const ReturnsSeveralIds = query("returnsSeveralIds", {
	*run() {
		return yield* Effect.succeed<BinId | CrateId>("bin");
	},
});

export const ReturnsBrandOrNone = query("returnsBrandOrNone", {
	*run() {
		return yield* Effect.succeed<Shelf | "none">("none");
	},
});
`,
};
