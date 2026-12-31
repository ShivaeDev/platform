import { Schema } from "effect";
import type { Route, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { Asks } from "#ui/Asks.ts";
import type { Queries } from "#ui/answers.ts";
import { answersView } from "#ui/answersView.ts";
import { audienceOf, type Who } from "#ui/audienceOf.ts";
import type { PageAt } from "#ui/needs.ts";
import type { Complete, Finished, ForVisitors, OnlyKnown, RejectionsOf, WhoFor } from "#ui/pageChecks.ts";
import type { Around, Drawn, Missing, Page, PageFrame, PersonOnly, Standing } from "#ui/pages.ts";
import type { Shown } from "#ui/partsShown.ts";
import type { ErrorIn, Values, Words } from "#ui/queryView.ts";
import type { SendCommand } from "#ui/SendCommand.ts";

type Fields = Schema.Struct.Fields;
type None = Record<never, never>;
type TypeOf<TField> = TField extends { readonly Type: infer T } ? T : never;

export interface At<TPath extends string, P, S extends Fields> {
	readonly params: {
		readonly [K in Route.PathParams<TPath> | (TPath extends `${string}/*` ? "*" : never)]: K extends keyof P ? TypeOf<P[K]> : string;
	};
	readonly search: Schema.Struct.Type<S>;
}

interface Reading {
	readonly goTo: (href: string, how?: { readonly instead?: boolean }) => Asks;
	readonly refresh: Asks;
	readonly refreshing: boolean;
}

type WithSession<TWho> = TWho extends ForVisitors ? unknown : { readonly session: RememberedSession };

type ParamsFor<TPath extends string, P> = {
	readonly [K in keyof P]: K extends Route.PathParams<TPath> ? P[K] : `the address has no :${K & string}`;
};

export interface Titled {
	readonly title: string;
}

export type OwnFrame = (h: Html.H<never>, page: Drawn, at: Titled) => View.Content<never, AlwaysThere>;

interface Definition<TPath extends string, TWho, P, S extends Fields, TQueries, C, F, TFinished> {
	readonly description?: Words<TQueries, NoInfer<At<TPath, P, S>>>;
	readonly frame?: (h: Html.H<never>, page: Drawn, at: NoInfer<At<TPath, P, S>> & Titled) => F;
	readonly missing?: Missing;
	readonly params?: ParamsFor<TPath, P>;
	readonly prerendered?: Finished<TPath, TWho, TQueries, TFinished>;
	readonly queries?: (at: NoInfer<At<TPath, P, S>>) => TQueries;
	// What stands there when a query is refused, by the name of the refusal. TypeScript reads the fields in their order, and it knows what
	// can be refused only after `queries`.
	readonly rejections?: RejectionsOf<ErrorIn<TQueries[keyof TQueries]>>;
	readonly search?: S;
	readonly title?: Words<TQueries, NoInfer<At<TPath, P, S>>>;
	readonly view?: (h: Html.H<Asks>, shown: NoInfer<At<TPath, P, S>> & Reading & Titled & Values<TQueries> & WithSession<NoInfer<TWho>>) => C;
	readonly who?: WhoFor<TWho, TQueries, C | F>;
}

export interface AppPage<out TPath extends string, P, S extends Fields, out TWho, out R = never> extends Page<At<TPath, P, S>, R> {
	readonly path: TPath;
	readonly who?: TWho;
}

const AnyAt = Schema.Struct({ params: Schema.Record(Schema.String, Schema.Any), search: Schema.Record(Schema.String, Schema.Any) });
type AnyAt = typeof AnyAt.Type;
type Needed<C> = unknown extends View.Requirements<C> ? never : View.Requirements<C>;

type AnyShown = AnyAt & Reading & Titled & Values<Queries>;
interface AnyDefinition extends Omit<Definition<string, Who, Fields, Fields, Queries, Shown<Asks>, Drawn, false>, "prerendered" | "view"> {
	readonly prerendered?: boolean;
	view?: (h: Html.H<Asks>, shown: AnyShown & WithSession<"signedIn">) => Shown<Asks>;
}

function mayRead(shown: AnyShown & Pick<Standing, "session">, who: Who): shown is AnyShown & WithSession<"signedIn"> {
	return shown.session !== null || who === "anybody" || who === "signedOut";
}

type AlwaysThere = Around | SendCommand;

type AnyFrame = NonNullable<AnyDefinition["frame"]>;

const frames = new WeakMap<AnyFrame, PageFrame<AnyAt>>();
function placed(frame: AnyFrame): PageFrame<AnyAt> {
	const known = frames.get(frame) ?? ((h, shown, { params, search }, title) => frame(h, shown, { params, search, title }));
	frames.set(frame, known);
	return known;
}

// One page of the app: its address, who may see it, what it reads and what it draws. `pnpm generate` adds it to the app under its name.
export function page<
	const TPath extends `/${string}`,
	const TWho extends Who,
	C extends View.Children<Asks, unknown> | View.Content<Asks, unknown> | false | string,
	const P extends Fields = None,
	const S extends Fields = None,
	const TQueries extends Readonly<Record<string, unknown>> = None,
	F extends View.Content<never, unknown> = View.Content<never>,
	const TFinished extends boolean = false,
	TKey extends string = never,
>(
	path: Complete<TPath, TKey, ErrorIn<TQueries[keyof TQueries]>, C, TQueries>,
	definition: Definition<TPath, TWho, P, S, TQueries, C, F, TFinished> & OnlyKnown<TKey>,
): AppPage<TPath, P, S, TWho, (TWho extends ForVisitors ? never : PageAt<"/sign-in">) | Exclude<Needed<C> | Needed<F>, AlwaysThere | PersonOnly>>;
export function page(path: string, definition: AnyDefinition): Page<AnyAt> & { readonly path: string } {
	const { description, frame, missing, prerendered = false, queries, rejections, title, view = () => "", who = "signedIn" } = definition;
	const queriesOf = queries && (({ params, search }: AnyAt) => queries({ params, search }));
	const Answers = answersView({
		description,
		events: Schema.Never,
		failures: rejections,
		name: path,
		props: AnyAt,
		queries: queriesOf ?? (() => ({})),
		title,
		view: (h, shown, whole) => {
			const all = whole && { ...shown, ...whole, title: typeof title === "function" ? title(shown) : (title ?? "") };
			return all !== undefined && mayRead(all, who) && view(h, all);
		},
	});
	return {
		audience: audienceOf(who),
		frame: frame && placed(frame),
		missing,
		path,
		prerendered,
		queries: queriesOf,
		title: typeof title === "string" ? title : undefined,
		titled: typeof title === "function" ? (values, { params, search }) => title({ ...values, params, search }) : undefined,
		view: (h, { params, search }, { framed, href, session }) => Answers(h, { at: { href, session }, framed, props: { params, search } }),
	};
}
