import type { HolderOf, PermissionsOf, SignInFor } from "@shivaedev/client/ui/needs.ts";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";

export type NeedsOfQuery<TChecks> = SignInFor<TChecks> | HolderOf<PermissionsOf<{ readonly query: ContractQuery<unknown, unknown, TChecks> }>>;
