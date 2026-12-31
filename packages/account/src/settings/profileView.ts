import { Predicate, Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Component, Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Auth } from "@shivaedev/client/Auth.ts";
import type { SetOrGoTo } from "@shivaedev/client/ui/Asks.ts";
import type { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { runningApp } from "@shivaedev/client/ui/runningApp.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import type { NeedsAccount, Profile } from "#account.ts";
import { offersOf } from "#ways/offers.ts";

export interface Known<TProps> {
	readonly offers: SignInOffers;
	readonly profile: Profile;
	readonly props: TProps;
}

interface Definition<TProps, C> {
	readonly name: string;
	readonly view: (h: Html.H<SetOrGoTo>, known: Known<TProps>) => C;
}

type Placed<TProps> = TProps & { readonly key?: string };
type Always = AtomRegistry | Component.Shared<"Session"> | ForSignedIn | GoTo | NeedsAccount | Router.Services | SendCommand;

// R is what this part needs beyond what each of them needs.
export type ProfileView<TProps = unknown, R = never> = <M>(
	h: Html.H<M>,
	...[placed]: unknown extends TProps ? [placed?: Placed<TProps>] : [placed: Placed<TProps>]
) => View.Content<M, Always | R>;

const AppAuth = Schema.declare((value): value is Auth => Predicate.isObject(value));

// A part of the page that finds out by itself whose account it is. The same question asked by several parts is asked once. A guest has no
// address and nothing to come back to, so they see none of the parts.
export function profileView<C extends View.Content<SetOrGoTo, unknown> | false, TProps = unknown>(
	definition: Definition<TProps, C>,
): ProfileView<NoInfer<TProps>, Exclude<View.Requirements<C>, Always>>;
export function profileView({ name, view }: Definition<unknown, View.Content<SetOrGoTo> | false>): ProfileView {
	const Answered = part(`${name}Answers`, {
		contract: Account,
		props: { auth: AppAuth, props: Schema.Any },
		queries: ({ api, auth }) => ({ offers: offersOf(auth), profile: api.profile.query() }),
		view: (h, { offers, profile, props }) => !profile.isGuest && view(h, { offers, profile, props }),
	});
	const Part = part(name, {
		props: { given: Schema.Any },
		queries: () => ({ app: runningApp }),
		view: (h, { app, given }) => app !== undefined && Answered(h, { auth: app.auth, props: given }),
	});
	return (h, { key, ...given } = {}) => Part(h, { ...(key !== undefined && { key }), given });
}
