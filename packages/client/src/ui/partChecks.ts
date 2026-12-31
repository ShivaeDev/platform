import type { View } from "effect/ui";
import type { StuckState } from "#ui/StuckState.ts";

type Taken = "api" | "coming" | "goTo" | "key" | "onEmit" | "refresh" | "refreshing" | "sending" | "set";
type Twice<P, S, TQueries> = Extract<keyof TQueries, Taken | keyof P | keyof S> | Extract<keyof S, Taken | keyof P> | Extract<keyof P, Taken>;
type FirstOf<TFirst, TSecond, TName> = [TFirst] extends [never] ? ([TSecond] extends [never] ? TName : TSecond) : TFirst;
type Renamed<TTwice> = TTwice extends string ? `rename ${TTwice}: the view gets another ${TTwice}` : never;

// Each of these is what the error says at the name of the part. It waits for the view, because an error before that leaves the view's own
// arguments without types.
export type Complete<TName, P, S, TQueries, C> =
	unknown extends View.Requirements<C> ? TName : FirstOf<Renamed<Twice<P, S, TQueries>>, StuckState<S>, TName>;

type Keys = "contract" | "events" | "props" | "queries" | "rejections" | "starts" | "state" | "view" | "who";
export type OnlyKnown<TKey extends string> = { readonly [K in TKey]: K extends Keys ? unknown : `a part has no ${K}` };
