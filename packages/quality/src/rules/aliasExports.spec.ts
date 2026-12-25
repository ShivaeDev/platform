import { biome } from "#rules/biome.ts";
import { noBarrel } from "#rules/noBarrel.ts";
import { qualityInstalled, repositoryHas, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { DEFAULT_FILES } from "#testing/adapters/tree.ts";
import { assertThat } from "#testing/assertThat.ts";

const SECOND_NAMES = {
	"src/chosen.ts": `import { ACTION_IDS, first, game, MAXIMUM, SaveV49, second } from "./owner.ts";
export const POLICIES = { first, second } as const satisfies Record<string, Policy>;
export const MODULES: Readonly<Record<Key, Module>> = { first, second };
export const STABLE_ACTION: ActionId = ACTION_IDS.GATHER_WOOD;
export const CurrentSave = SaveV49;
export const policies = { first, second } as const; // reported: "./owner.ts"
export const GATHER_WOOD = ACTION_IDS.GATHER_WOOD; // reported: "./owner.ts"
export const LIMIT = MAXIMUM; // reported: "./owner.ts"
export const start = game.start; // reported: "./owner.ts"
`,
	"src/client/routing.ts": `import type { SessionRouting } from "@shivaedev/react/client/sessionRouter.ts";
import { Home } from "./Home.tsx";
import { Shell } from "./Shell.tsx";
export const routing = { home: Home, shell: Shell } satisfies SessionRouting;
`,
	"src/columns.ts": `import { createColumnHelper } from "library";
export const plain = () => createColumnHelper(); // reported: "library"
export const arrow = () => createColumnHelper<Feature>();
export function declared() { return createColumnHelper<Feature>(); }
export const expression = function () { return createColumnHelper<Feature>(); };
export const configured = (options: Options) => createColumnHelper<Feature>(options);
`,
	"src/index.d.ts": `export declare const version: string;
`,
	"src/index.ts": `// reported: Name the module after its purpose and import it directly.
export function index() { return 1; }
`,
	"src/indexed.tsx": `export function indexed() { return 1; }
`,
	"src/names.ts": `import { original, read, write } from "./owner.ts";
import initial from "./default.ts";
import * as owner from "./owner.ts";
import { original as imported } from "./renamed.ts";
export const annotated: typeof original = original; // reported: Help: Import directly from "./owner.ts" and remove the second name.
export const facade = { read, save: write } as const; // reported: "./owner.ts"
export const mixed = { ...owner, imported }; // reported: "./owner.ts", "./renamed.ts"
export function declared(value: string) { return original(value); } // reported: "./owner.ts"
export const arrow = (value: string) => owner.original(value); // reported: "./owner.ts"
export const spread = (...values: string[]) => imported(...values); // reported: "./renamed.ts"
const later = initial; // reported: "./default.ts"
export { later };
const direct: typeof original = original;
const next = direct;
export const chained = { read: next }; // reported: "./owner.ts"
`,
	"src/nested/index.tsx": `// reported: Name the module after its purpose and import it directly.
export function index() { return 1; }
`,
	"src/server/facades.ts": `import type { AppModule } from "@shivaedev/server/AppModule.ts";
import type { AppModule as OwnModule } from "./AppModule.ts";
import type { Api } from "./api.ts";
import { Water } from "./water.ts";
import { waterRepositories } from "./waterRepositories.ts";
export const api = { Water, waterRepositories } satisfies Api; // reported: "./water.ts", "./waterRepositories.ts"
export const cast = { module: Water, services: waterRepositories } as AppModule; // reported: "./water.ts", "./waterRepositories.ts"
export const annotated: AppModule = { module: Water, services: waterRepositories }; // reported: "./water.ts", "./waterRepositories.ts"
export const unchecked = { module: Water, services: waterRepositories }; // reported: "./water.ts", "./waterRepositories.ts"
export const own = { module: Water, services: waterRepositories } satisfies OwnModule; // reported: "./water.ts", "./waterRepositories.ts"
`,
	"src/server/registrations.ts": `import { Layer } from "effect";
import type { AppModule } from "@shivaedev/server/AppModule.ts";
import type * as Server from "@shivaedev/server/AppModule.ts";
import { TrainingTables } from "./trainingTables.ts";
import { usageAdmin } from "./usageAdmin.ts";
import { Water } from "./water.ts";
import { waterRepositories } from "./waterRepositories.ts";
export const water = { module: Water, services: waterRepositories } satisfies AppModule;
export const household = { module: Water, services: Layer.empty } satisfies AppModule;
export const training = { module: Water, services: TrainingTables.layer } satisfies AppModule;
export const namespaced = { module: Water, services: waterRepositories } satisfies Server.AppModule;
export const usage = { admin: usageAdmin } satisfies AppModule;
const registered = ({ module: Water, services: waterRepositories }) satisfies AppModule;
export { registered as listed };
`,
	"src/wrappers.ts": `import { original } from "./owner.ts";
export const normalized = (value: string) => original(value.trim());
export function logged(value: string) { console.log(value); return original(value); }
export const configured = (value: string) => original(value, true);
export const swapped = (left: string, right: string) => original(right, left);
export const defaulted = (value = "default") => original(value);
export const shadowed = (original: (value: string) => string) => original(original);
export async function promised(value: string) { return original(value); }
export function adapted(value: string): unknown;
export function adapted(value: string) { return original(value); }
const originalName = 1;
export const localAlias = originalName;
`,
};

ruleStory.it(
	"an import keeps one name: a second name or an index module is reported, a wrapper that adds something, a value chosen among others and what an app registers with Platform are not",
	[repositoryShows(SECOND_NAMES)],
	function* ({ check, marked }) {
		yield* check(noBarrel);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SECOND_NAMES));
	},
);

const SECOND_TYPE_NAMES = {
	"src/types.ts": `import type Default from "./default.ts";
import type { Other } from "./other.ts";
import { create, type First, type Original as Renamed } from "./owner.ts";
import type { SaveV49 } from "./save.ts";

export type Alias = Renamed; // reported: Help: Import the type from "./owner.ts", the module that defines it, and remove the second name.
export type Another = Other; // reported: "./other.ts"
export type DefaultAlias = Default; // reported: "./default.ts"
export type CurrentSave = SaveV49;
export type Refined = First & { readonly extra: string };
export type Selected = Pick<First, "id">;
export const first: First = create("first");
`,
};

ruleStory.it(
	"an imported type keeps one name too, while a type built from it and the current one of several versions get their own",
	[qualityInstalled(), repositoryHas(...DEFAULT_FILES.filter(({ path }) => path !== "src/value.ts")), repositoryShows(SECOND_TYPE_NAMES)],
	function* ({ check, marked }) {
		yield* check(biome);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SECOND_TYPE_NAMES));
	},
);
