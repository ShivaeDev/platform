import { serviceIds } from "#rules/effect/serviceIds.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const WORKSPACE = {
	"examples/app/package.json": '{ "name": "@shivaedev/example" }',
	"examples/app/store.ts": 'import { Context } from "effect";\nContext.Service<Store>()("Store");\n',
	"package.json": '{ "workspaces": ["examples/*", "packages/*", "packages/group/*"] }',
	"packages/group/domain/package.json": '{ "name": "@antumbra/domain" }',
	"packages/group/domain/src/services.ts": `import { Context } from "effect";

Context.Service<Store>()("@antumbra/domain/Store");
Context.Service<Store>()("@antumbra/group/Store"); // reported: Service id "@antumbra/group/Store" must start with "@antumbra/domain/".
`,
	"packages/group/package.json": '{ "name": "@antumbra/group" }',
	"packages/service/package.json": '{ "name": "@shivaedev/service" }',
	"packages/service/src/local.ts": `import { defineService } from "#defineService.ts";

defineService({ id: "Local" }); // reported: Service id "Local" must start with "@shivaedev/service/".
`,
	"packages/store/package.json": '{ "name": "@shivaedev/store" }',
	"packages/store/src/adapters/store.ts": `import * as C from "effect/Context";

const { Service: tag } = C;
tag<Store>()(\`@shivaedev/other/Store\`); // reported: Service id "@shivaedev/other/Store" must start with
`,
	"packages/store/src/guard.spec.ts": `import { Service as tag } from "effect/rpc/RpcMiddleware";

tag<Guard>()(""); // reported: Service id "" must start with
`,
	"packages/store/src/services.ts": `import { Context } from "effect";
import { RpcMiddleware } from "effect/rpc";
import { defineService } from "@shivaedev/service/defineService.ts";

Context.Service<Store>()("Store"); // reported: Service id "Store" must start with "@shivaedev/store/". Prefix the id with its package name and update references to that id.
Context.Service<Store>("Store"); // reported
Context.Service<Store>("@shivaedev/store"); // reported: Service id "@shivaedev/store" must start with "@shivaedev/store/".
Context.Reference("Store", { defaultValue: () => 0 }); // reported
defineService({ id: "Store", methods: {} }); // reported
RpcMiddleware.Service<Store>()("Store"); // reported
RpcMiddleware.Tag<Store>()("Store"); // reported

Context.Service<Store>()("@shivaedev/store/Store");
Context.Service<Store>("@shivaedev/store/Other");
Context.Reference("@shivaedev/store/Count", { defaultValue: () => 0 });
defineService({ id: "@shivaedev/store/Defined", methods: {} });
RpcMiddleware.Service<Store>()("@shivaedev/store/Guard");
RpcMiddleware.Tag<Store>()("@shivaedev/store/LegacyGuard");

const id = "Store";
Context.Service<Store>()(id);
Context.Reference("store/" + id, { defaultValue: () => 0 });
const Other = { Service: (name) => name };
Other.Service("Store");
`,
	"packages/store/src/test-support/store.ts": `import { defineService as service } from "@shivaedev/service/defineService.ts";

service({ "id": "@shivaedev/storehouse/Store" }); // reported: Service id "@shivaedev/storehouse/Store" must start with
`,
	"packages/store/src/unrelated.ts": `export function defineService(value) {
	return value;
}
defineService({ id: "Store" });
`,
};

ruleStory.it(
	"effect/service-ids reports a literal service id without its package's prefix, however the constructor is imported, and leaves computed ids, unrelated constructors and files outside packages/ alone",
	[repositoryShows(WORKSPACE)],
	function* ({ check, marked }) {
		yield* check(serviceIds);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(WORKSPACE));
	},
);
