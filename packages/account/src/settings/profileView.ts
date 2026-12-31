import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Auth } from "@shivaedev/client/Auth.ts";
import type { Asks } from "@shivaedev/client/ui/Asks.ts";
import type { ForSignedIn } from "@shivaedev/client/ui/needs.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { RunningApp } from "@shivaedev/client/ui/runningApp.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import type { SignInOffers } from "@shivaedev/identity/signInOffers.ts";
import type { NeedsAccount, Profile } from "#account.ts";
import { offersOf } from "#ways/offers.ts";

export interface Known<TProps> {
	readonly offers: SignInOffers;
	readonly profile: Profile;
	readonly props: TProps;
}

interface Asked {
	readonly api: ContractClient<typeof Account>;
	readonly auth: Auth;
	readonly props: unknown;
}

interface Definition<TProps, C> {
	readonly name: string;
	readonly view: (h: Html.H<Asks>, known: Known<TProps>) => C;
}

type Placed<TProps> = { readonly key?: string } & (unknown extends TProps ? { readonly props?: undefined } : { readonly props: TProps });

type Always = AtomRegistry | Component.Shared<"Session"> | ForSignedIn | NeedsAccount | SendCommand;

// R is what this part needs beyond what each of them needs.
export type ProfileView<TProps = unknown, R = never> = <M>(h: Html.H<M>, placed: Placed<TProps>) => View.Content<M, Always | R>;

// A part of the page that finds out by itself whose account it is. The same question asked by several parts is asked once. A guest has no
// address and nothing to come back to, so they see none of the parts.
export function profileView<C extends View.Content<Asks, unknown> | false, TProps = unknown>(
	definition: Definition<TProps, C>,
): ProfileView<TProps, Exclude<View.Requirements<C>, Always>>;
export function profileView({ name, view }: Definition<unknown, View.Content<Asks> | false>): ProfileView {
	const Answered = queryView({
		name: `${name}Answers`,
		queries: ({ api, auth }: Asked) => ({ offers: offersOf(auth), profile: api.profile.query() }),
		view: (h, { offers, profile, props }) => !profile.isGuest && view(h, { offers, profile, props }),
	});
	const Part = Html.component({
		message: Schema.Never,
		model: Schema.Null,
		name,
		props: Schema.Struct({ given: Schema.Any }),
		reads: { app: RunningApp },
	}).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => {
			const { app } = h.reads;
			const api = app?.client.clientFor(Account);
			return h.div
				.style({ display: "contents" })
				.children(app !== undefined && api !== undefined && Answered(h, { props: { api, auth: app.auth, props: h.props.given } }));
		},
	});
	return (h, { key, props }) => Part(h, { key, props: { given: props } });
}
