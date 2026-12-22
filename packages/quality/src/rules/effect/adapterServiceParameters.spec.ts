import { expect } from "@effect/vitest";
import { serviceParameters } from "#rules/effect/serviceParameters.ts";
import { adapterServiceFiles } from "#test/adapterServiceFiles.ts";
import { effectResolves, serviceModule } from "#test/effectPolicyFiles.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { repositoryHas } from "#test/ruleStory.ts";
import { serviceKitDataFiles, serviceKitFiles, serviceKitResolves } from "#test/serviceKitFiles.ts";

const repository = ruleCases.repository(effectResolves());

for (const path of ["apps/desktop/script/adapters/renderer-tooling.ts", "apps/desktop/script/renderer-tooling.ts"]) {
	ruleCases.it(
		`service parameters accepts a foreign server constructed and passed in ${path}`,
		[repository.has(...adapterServiceFiles.map((file) => (file.path.endsWith("renderer-tooling.ts") ? { ...file, path } : file)))],
		function* ({ check }) {
			expect(yield* check(serviceParameters)).toStrictEqual([]);
		},
	);
}

ruleCases.it(
	"service parameters follows construction through a local foreign acquisition helper",
	[
		repository.has(
			...adapterServiceFiles.map((file) => ({
				...file,
				content: file.content
					.replace("export const renderer", "const open = () => createServer();\nexport const renderer")
					.replace("() => createServer())", "() => open())"),
			})),
		),
	],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([]);
	},
);

ruleCases.it(
	"service parameters rejects the same foreign server when it comes from the environment",
	[
		repository.has(
			...adapterServiceFiles.map((file) =>
				file.path.endsWith("renderer-tooling.ts")
					? {
							...file,
							content: `import { RendererServer } from "../../../../src/RendererServer.ts";\n${file.content.replace("Effect.promise(() => createServer())", "RendererServer")}`,
						}
					: file,
			),
		),
	],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([
			expect.objectContaining({ message: expect.stringContaining("Parameter server carries a service.") }),
		]);
	},
);

ruleCases.it(
	"service parameters rejects an environment resource passed from another adapter module",
	[
		repository.has(...adapterServiceFiles, {
			content: `import { Effect } from "effect";
import { RendererServer } from "../../../../src/RendererServer.ts";
import { close } from "./renderer-tooling.ts";
export const borrowed = Effect.gen(function* () { yield* close(yield* RendererServer); });`,
			path: "apps/desktop/script/adapters/borrowed.ts",
		}),
	],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([
			expect.objectContaining({ message: expect.stringContaining("Parameter server carries a service.") }),
		]);
	},
);

ruleCases.it(
	"service parameters follows a foreign factory through typed promise acquisition",
	[
		repository.has(
			...adapterServiceFiles.map((file) => ({
				...file,
				content: file.content.replace(
					"Effect.promise(() => createServer())",
					"Effect.tryPromise({ try: () => createServer(), catch: (cause) => cause })",
				),
			})),
		),
	],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([]);
	},
);

for (const path of ["src/runtime.ts", "src/adapters/runtime.ts"]) {
	ruleCases.it(
		`service parameters rejects non-exported runtime service plumbing in ${path}`,
		[repository.has(serviceModule(path, "function local(store: StoreShape) { return store.read(); }"))],
		function* ({ check }) {
			expect(yield* check(serviceParameters)).toStrictEqual([expect.objectContaining({ file: path })]);
		},
	);
}

ruleCases.it(
	"service parameters keeps test-kit engine arguments separate from runtime services",
	[
		repository.has(
			serviceModule("src/test-support/kit.ts", "export const inspect = (store: StoreShape) => store;"),
			serviceModule("src/runtime.ts", "function local(store: StoreShape) { return store.read(); }"),
		),
	],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([expect.objectContaining({ file: "src/runtime.ts" })]);
	},
);

ruleCases.it(
	"service parameters accepts story-kit engine callbacks beside a rejected runtime helper",
	[repository.case(serviceKitResolves(), repositoryHas(...serviceKitFiles))],
	function* ({ check }) {
		expect(yield* check(serviceParameters)).toStrictEqual([
			expect.objectContaining({ file: "src/application-story.ts", message: expect.stringContaining("Parameter store carries a service.") }),
			expect.objectContaining({ file: "src/application-story.ts", message: expect.stringContaining("Parameter store carries a service.") }),
		]);
	},
);

ruleCases.it(
	"service parameters accepts inline Vite plugin callbacks beside local methods taking the same service",
	[
		repository.has(
			...adapterServiceFiles.slice(0, 3).map((file) => ({
				...file,
				content: file.path.endsWith("index.d.ts")
					? `${file.content}\ntype ObjectHook<T> = T | { handler: T; order?: "pre" | "post" | null };\nexport type ServerHook = (server: ViteDevServer) => void;\nexport interface Plugin { readonly name: string; configureServer?: ObjectHook<ServerHook>; }\nexport type PluginOption = Plugin | readonly PluginOption[] | Promise<PluginOption> | false | null | undefined;\nexport interface InlineConfig { readonly plugins?: PluginOption[]; }\nexport declare function createServer(config?: InlineConfig): Promise<ViteDevServer>;`
					: file.content,
			})),
			{
				content: `import { createServer, type Plugin, type ViteDevServer } from "vite";
export const plugin: Plugin = { name: "declared", configureServer(server) { void server.close(); } };
void createServer({ plugins: [{ name: "inline", configureServer(server) { void server.close(); } }] });
interface Local { configureServer(server: ViteDevServer): void; }
export const local: Local = { configureServer(server) { void server.close(); } };`,
				path: "src/adapters/plugin.ts",
			},
		),
	],
	function* ({ check }) {
		const findings = yield* check(serviceParameters);

		expect(findings).toStrictEqual([
			expect.objectContaining({ file: "src/adapters/plugin.ts", line: 4 }),
			expect.objectContaining({ file: "src/adapters/plugin.ts", line: 5 }),
		]);
	},
);

ruleCases.it(
	"service parameters accepts a class callback from a foreign interface and reports a local interface callback",
	[
		repository.has(
			...adapterServiceFiles.slice(0, 3),
			{
				content: `import type { ViteDevServer } from "vite";
export interface TestCase { readonly server: ViteDevServer; }
export interface Reporter { onTestCaseResult(testCase: TestCase): void; }`,
				path: "node_modules/vitest.d.ts",
			},
			{
				content: `import type { Reporter } from "vitest";
import type { ViteDevServer } from "vite";
export class VitestReporter implements Reporter { onTestCaseResult(testCase: import("vitest").TestCase) { void testCase.server.close(); } }
interface LocalReporter { onTestCaseResult(testCase: ViteDevServer): void; }
export class Local implements LocalReporter { onTestCaseResult(testCase: ViteDevServer) { void testCase.close(); } }`,
				path: "src/adapters/reporter.ts",
			},
		),
	],
	function* ({ check }) {
		const findings = yield* check(serviceParameters);

		expect(findings).toStrictEqual([expect.objectContaining({ file: "src/adapters/reporter.ts", line: 5 })]);
	},
);

for (const runtime of [false, true]) {
	ruleCases.it(
		`service parameters ${runtime ? "rejects a runtime service shape" : "accepts plain data also used as kit state"}`,
		[repository.has(...serviceKitDataFiles(runtime))],
		function* ({ check }) {
			expect(yield* check(serviceParameters)).toStrictEqual(runtime ? [expect.objectContaining({ file: "src/state.ts" })] : []);
		},
	);
}
