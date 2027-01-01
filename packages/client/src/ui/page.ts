import { Schema } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { AnswersShown, Doing, Reading, Started, StartedNeeds } from "#ui/AnswersShown.ts";
import type { SetOrGoTo } from "#ui/Asks.ts";
import { answersView } from "#ui/answersView.ts";
import { atomsOf, type Queries } from "#ui/atomsOf.ts";
import { audienceOf, type Who } from "#ui/audienceOf.ts";
import type { PageAt } from "#ui/needs.ts";
import type { Drawing } from "#ui/oneElement.ts";
import type { AlwaysThere, At, Fields, None, PageDefinition, Titled, WithSession } from "#ui/PageDefinition.ts";
import type { Complete, ForVisitors, OnlyKnown } from "#ui/pageChecks.ts";
import type { Drawn, Page, PageFrame, PersonOnly, Standing } from "#ui/pages.ts";
import { failuresOf } from "#ui/rejections.ts";
import type { State } from "#ui/steps.ts";
import type { ValuesOf } from "#ui/valuesOf.ts";

export interface AppPage<out TPath extends string, P, S extends Fields, out TWho, out R = never> extends Page<At<TPath, P, S>, R> {
	readonly path: TPath;
	readonly who?: TWho;
}

const AnyAt = Schema.Struct({ params: Schema.Record(Schema.String, Schema.Any), search: Schema.Record(Schema.String, Schema.Any) });
type AnyAt = typeof AnyAt.Type;
type Needed<C> = unknown extends View.Requirements<C> ? never : View.Requirements<C>;

type AnyShown = AnyAt & Doing<State> & Reading & Titled & ValuesOf<Queries>;
interface AnyDefinition
	extends Omit<
		PageDefinition<string, Who, Fields, Fields, Queries, Drawing<SetOrGoTo>, Drawn, false, None, Started>,
		"starts" | "prerendered" | "state" | "view"
	> {
	readonly prerendered?: boolean;
	readonly starts?: AnswersShown<AnyAt, never>["starts"];
	readonly state?: State;
	view?: (h: Html.H<SetOrGoTo>, shown: AnyShown & WithSession<"signedIn">) => Drawing<SetOrGoTo>;
}

function mayRead(shown: AnyShown & Pick<Standing, "session">, who: Who): shown is AnyShown & WithSession<"signedIn"> {
	return shown.session !== null || who === "anybody" || who === "signedOut";
}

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
	C extends Drawing<SetOrGoTo, unknown>,
	const P extends Fields = None,
	const S extends Fields = None,
	const TQueries extends Readonly<Record<string, unknown>> = None,
	F extends View.Content<never, unknown> = View.Content<never>,
	const TFinished extends boolean = false,
	TState extends State = None,
	const TStarts extends Started = undefined,
	TKey extends string = never,
>(
	path: Complete<TPath, TKey, C, TQueries, TState>,
	definition: PageDefinition<TPath, TWho, P, S, TQueries, C, F, TFinished, TState, TStarts> & OnlyKnown<TKey>,
): AppPage<
	TPath,
	P,
	S,
	TWho,
	(TWho extends ForVisitors ? never : PageAt<"/sign-in">) | Exclude<Needed<C> | Needed<F> | StartedNeeds<TStarts>, AlwaysThere | PersonOnly>
>;
export function page(path: string, definition: AnyDefinition): Page<AnyAt> & { readonly path: string } {
	const {
		description,
		frame,
		linkPreview,
		missing,
		starts,
		prerendered = false,
		queries,
		rejections,
		state,
		title,
		view = () => "",
		who = "signedIn",
	} = definition;
	const queriesOf = queries && (({ params, search, ...held }: AnyAt) => atomsOf(queries({ ...state, ...held, params, search })));
	const Answers = answersView({
		description,
		events: Schema.Never,
		failures: failuresOf(rejections),
		name: path,
		props: AnyAt,
		queries: queriesOf ?? (() => ({})),
		starts,
		state,
		title,
		view: (h, shown, whole) => {
			const all = whole && { ...shown, ...whole, title: typeof title === "function" ? title(shown) : (title ?? "") };
			return all !== undefined && mayRead(all, who) && view(h, all);
		},
	});
	return {
		audience: audienceOf(who),
		frame: frame && placed(frame),
		linkPreview,
		missing,
		path,
		prerendered,
		queries: queriesOf,
		title: typeof title === "string" ? title : undefined,
		titled: typeof title === "function" ? (values, { params, search }) => title({ ...values, params, search }) : undefined,
		view: (h, { params, search }, { framed, session }) => Answers(h, { at: { session }, framed, props: { params, search } }),
	};
}
