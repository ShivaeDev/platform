import type { AnyRoute } from "@tanstack/react-router";
import type * as Atom from "effect/reactivity/Atom";
import { expectTypeOf } from "vitest";
import type { ContractClient, ContractsClient } from "@shivaedev/contract/makeClient.ts";
import { queryRoute } from "#client/adapters/queryRoute.ts";
import { type ClientApp, clientApp } from "#client/app.ts";
import { clientModule } from "#client/module.ts";
import type { SessionRouter } from "#client/sessionRouter.ts";
import type { ShellBrand, ShellState } from "#client/shellQuery.ts";
import { Counter, Profile } from "#test/client-app/backend.ts";

export const counted = clientModule({ profile: Profile, tally: Counter }, ({ profile, tally }) => {
	expectTypeOf(tally).toEqualTypeOf<ContractClient<typeof Counter>>();
	expectTypeOf(profile).toEqualTypeOf<ContractClient<typeof Profile>>();
	// @ts-expect-error A module's client has only its own contract's operations.
	tally.viewer.query();
	// @ts-expect-error A command's payload stays typed.
	tally.bump.run({ title: "Dune" });
	return { warm: [tally.count.query()] };
});

// @ts-expect-error A module names only contracts.
export const unnamed = clientModule({ tally: "Counter" }, () => ({}));

// @ts-expect-error warm takes atoms.
export const unwarmed = clientModule({ tally: Counter }, ({ tally }) => ({ warm: [tally.count] }));

export const clocked = clientModule({ tally: Counter }, ({ tally }, { runtime }) => {
	expectTypeOf(runtime).toEqualTypeOf<Atom.AtomRuntime<ContractsClient>>();
	expectTypeOf(runtime).toEqualTypeOf(tally.count.runtime);
	return {};
});

export const app: ClientApp<AnyRoute> = clientApp([counted, unwarmed]);

export const shelled = clientModule({ tally: Counter }, ({ tally }) => ({ shell: queryRoute(() => tally.count.query()) }));

type ShellOf<TRouter> = TRouter extends ShellBrand<infer TShell> ? ShellState<TShell> : "not branded";
const shellApp = clientApp([counted, shelled]);
const bareApp = clientApp([counted]);
expectTypeOf<ShellOf<SessionRouter<typeof shellApp>>["data"]>().toEqualTypeOf<number>();
expectTypeOf<ShellOf<SessionRouter<typeof bareApp>>>().toBeNever();

declare module "#client/module.ts" {
	interface ModuleExtensions {
		readonly badge?: string;
	}
}

export const badged = clientModule({ tally: Counter }, () => ({}), { badge: "new" });
expectTypeOf(badged.badge).toEqualTypeOf<"new">();

// @ts-expect-error A module declares only the parts another package added to ModuleExtensions.
export const unbadged = clientModule({ tally: Counter }, () => ({}), { unknown: true });
