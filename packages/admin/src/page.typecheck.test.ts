import { Effect, Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { expectTypeOf } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { adminPage } from "#page.ts";
import { JobsPermission } from "#permissions.ts";
import { TasksPage } from "#test/TasksPage.ts";
import { TasksPermission } from "#test/taskPermission.ts";

const Names = query("names", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String });
const page = adminPage({
	contract: contract("admin.workspaces", { keyScope: "session", queries: [Names] }),
	permission: TasksPermission,
	route: { path: "/admin/workspaces", title: "Workspaces" },
});
expectTypeOf(page.contract.declaration.keyScope).toEqualTypeOf<"session">();
expectTypeOf(page.contract.middleware(JobsPermission).declaration.keyScope).toEqualTypeOf<"session">();
expectTypeOf(TasksPage.contract.declaration.keyScope).toEqualTypeOf<undefined>();

declare const registry: AtomRegistry.AtomRegistry;
makeClient({ workspaces: page.contract }, { registry });
// @ts-expect-error Admin pages retain the session contract's owning-registry requirement.
makeClient({ workspaces: page.contract });
// @ts-expect-error Other client options do not replace the owning registry.
makeClient({ workspaces: page.contract }, { url: "/rpc" });
