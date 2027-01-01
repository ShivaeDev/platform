import { Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import type { AnswersShown, Doing, Reading, Started, StartedNeeds, Tagged } from "#ui/AnswersShown.ts";
import type { SetOrGoTo } from "#ui/Asks.ts";
import { peopleIn } from "#ui/answers.ts";
import { answersView } from "#ui/answersView.ts";
import { atomsOf, type Queries } from "#ui/atomsOf.ts";
import type { GoTo } from "#ui/GoTo.ts";
import type { ChecksOf, ContractFor, ForHolder, Granted, HolderOf, PermissionsOf, SignInFor } from "#ui/needs.ts";
import type { Drawing } from "#ui/oneElement.ts";
import { own } from "#ui/own.ts";
import type { Fields, None } from "#ui/PageDefinition.ts";
import { Permitted } from "#ui/Permitted.ts";
import type { RejectionsOf } from "#ui/pageChecks.ts";
import type { Complete, OnlyKnown } from "#ui/partChecks.ts";
import { failuresOf } from "#ui/rejections.ts";
import type { State } from "#ui/steps.ts";
import type { ErrorIn, ValuesOf } from "#ui/valuesOf.ts";
import { type Drawn, withClient } from "#ui/withClient.ts";

type Client<TContract> = [TContract] extends [ClientContract]
	? [TContract] extends [never]
		? unknown
		: { readonly api: ContractClient<TContract> }
	: unknown;

interface Definition<P extends Fields, S extends State, TQueries, TEvent extends Tagged, C, TStarts, TContract, TWho> {
	readonly contract?: TContract;
	readonly events?: Schema.Codec<TEvent, unknown>;
	readonly props?: P;
	readonly queries?: (given: Client<TContract> & S & Schema.Struct.Type<P>) => TQueries;
	readonly rejections?: RejectionsOf<ErrorIn<TQueries[keyof TQueries]>>;
	readonly starts?: (
		now: Client<TContract> & Doing<S, TEvent> & S & Schema.Struct.Type<P> & ValuesOf<TQueries>,
		before: (Schema.Struct.Type<P> & ValuesOf<TQueries>) | undefined,
	) => TStarts;
	readonly state?: S;
	readonly view: (
		h: Html.H<SetOrGoTo | TEvent>,
		shown: Client<TContract> & Doing<S, TEvent> & Reading & S & Schema.Struct.Type<P> & ValuesOf<TQueries>,
	) => C;
	readonly who?: TWho;
}

type Placed<P extends Fields, TEvent extends Tagged, Msg> = Schema.Struct.Type<P> & { readonly key?: string } & ([TEvent] extends [never]
		? { readonly onEmit?: undefined }
		: { readonly onEmit: { readonly [Tag in TEvent["_tag"]]: (event: Extract<TEvent, { readonly _tag: Tag }>) => Msg } });

export type Part<P extends Fields, out R = never, TEvent extends Tagged = never> = <Msg>(
	h: Html.H<Msg>,
	...[placed]: Partial<Placed<P, TEvent, Msg>> extends Placed<P, TEvent, Msg> ? [placed?: Placed<P, TEvent, Msg>] : [placed: Placed<P, TEvent, Msg>]
) => View.Content<Msg, AtomRegistry.AtomRegistry | GoTo | R | Router.Services>;

type AnyDefinition = Omit<Partial<AnswersShown<object, Tagged>>, "props" | "queries" | "view"> &
	Pick<AnswersShown<object, Tagged>, "view"> & {
		readonly contract?: ClientContract;
		readonly props?: Fields;
		readonly queries?: (given: object) => Queries;
		readonly rejections?: object;
		readonly who?: Permission;
	};

interface AnyPlaced {
	readonly key?: string;
	readonly onEmit?: Readonly<Record<string, (event: Tagged) => never>>;
}

// A part of a page: what it is given, what it reads, what it remembers and what it draws. It says so while its queries are on their way or
// cannot be read. TypeScript reads the fields in their order, so `starts`, which gets the answers, comes after `queries`.
// Whoever does not hold the permission in `who` gets nothing, and nothing is read for them.
export function part<
	const TName extends string,
	C extends Drawing<SetOrGoTo | TEvent, unknown>,
	const P extends Fields = None,
	S extends State = None,
	const TQueries extends Readonly<Record<string, unknown>> = None,
	TEvent extends Tagged = never,
	const TStarts extends Started = undefined,
	TKey extends string = never,
	TContract extends ClientContract = never,
	const TWho extends Permission | undefined = undefined,
>(
	name: Complete<TName, P, S, TQueries, C>,
	definition: Definition<P, S, TQueries, TEvent, C, TStarts, TContract, TWho> & OnlyKnown<TKey>,
): Part<
	P,
	| Exclude<HolderOf<PermissionsOf<TQueries>> | View.Requirements<C>, ForHolder<Granted<TWho>>>
	| ContractFor<TContract>
	| SignInFor<ChecksOf<TQueries[keyof TQueries]>>
	| StartedNeeds<TStarts>,
	TEvent
>;
export function part(name: string, { contract, props = {}, rejections, view, who, ...definition }: AnyDefinition): unknown {
	const { events = trusted<Schema.Codec<Tagged, unknown>>(Schema.Never) } = definition;
	const { queries: asks = () => ({}), state } = definition;
	function queries(given: object) {
		return atomsOf(asks(given));
	}
	const Answers = answersView({
		...definition,
		events,
		failures: failuresOf(rejections),
		isPart: true,
		name,
		props: trusted<Schema.Codec<object, unknown>>(Schema.Struct(props)),
		queries,
		view,
	});
	// Another person's data starts the part anew, or what it remembers of one client would stand under the name of the next.
	function keyFor(key: string | undefined, given: object) {
		const people = peopleIn(own(() => queries({ ...state, ...given })) ?? {});
		return people === "" ? key : `${key ?? ""} ${people}`;
	}
	function draws<Msg>(h: Html.H<Msg>, { given, key, tells }: Drawn<Msg>) {
		const named = keyFor(key, given);
		return Answers(h, { ...(named !== undefined && { key: named }), onEmit: tells, props: given });
	}
	const drawn = contract === undefined ? draws : withClient(contract, { draws, events, name });
	return <Msg>(h: Html.H<Msg>, { key, onEmit, ...given }: AnyPlaced = {}) => {
		const shown = drawn<Msg>(h, { given, key, tells: (event) => trusted<Msg>(onEmit?.[event._tag]?.(event)) });
		return who === undefined ? shown : Permitted(h, { key: `${name} ${key ?? ""}`, part: shown, permission: who });
	};
}
