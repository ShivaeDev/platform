import type { Component, View } from "effect/ui";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import type { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import type { PermissionCheck } from "@shivaedev/identity/permissionMiddleware.ts";
import type { Page, PersonOnly } from "#ui/pages.ts";

// What a ready part of a page needs of the app around it. These are only types: a part names them among its requirements, and `sessionApp`
// takes away what the app has.
export interface NeedsAuth {
	readonly "~@shivaedev/client/NeedsAuth": true;
}

export interface NeedsContract<out TName extends string> {
	readonly "~@shivaedev/client/NeedsContract": TName;
}

export interface ForSignedIn {
	readonly "~@shivaedev/client/ForSignedIn": true;
}

export type SignInFor<TChecks> = [Extract<TChecks, AuthenticatedUser | PermissionCheck>] extends [never] ? never : ForSignedIn;

export type ChecksOf<TQuery> = [0] extends [1 & TQuery] ? never : TQuery extends ContractQuery<unknown, unknown, infer TChecks> ? TChecks : never;

export interface AtPath<out TPath extends string> {
	readonly "~@shivaedev/client/PageAt": TPath;
}

export type PageAt<TPath extends string> = TPath extends string ? AtPath<TPath> : never;

export type Needs = NeedsAuth | NeedsContract<string> | PageAt<string>;

// The compiler prints a type by its name, so the sentences stand in a property, which has none.
interface Lacks<R> {
	readonly sentence:
		| (R extends AtPath<infer TPath> ? `This page leads to ${TPath}, and no route has that address` : never)
		| (R extends NeedsContract<infer TName> ? `This page needs the contract ${TName}: name it in connect({ … })` : never)
		| (R extends NeedsAuth ? "This page needs the auth that makeAuth() makes" : never)
		| (R extends Component.Shared<"Session"> ? 'This page needs somebody who is signed in: give it who: "signedIn"' : never);
}

type Sentence<R, TGiven> = [Lacks<Exclude<R, TGiven>>["sentence"]] extends [never] ? unknown : Lacks<Exclude<R, TGiven>>["sentence"];

export type Checked<TPages, TGiven> = {
	readonly [K in keyof TPages]: TPages[K] extends Page<never, infer R> ? Sentence<R, TGiven> : unknown;
};

export type CheckedShell<TShell, TGiven> = Sentence<Exclude<View.Requirements<TShell>, PersonOnly>, TGiven>;
