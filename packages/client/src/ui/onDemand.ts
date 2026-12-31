import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { backOnline, isOffline } from "#backOnline.ts";
import { audienceOf, type Who } from "#ui/audienceOf.ts";
import { loadCode } from "#ui/loadCode.ts";
import type { Page } from "#ui/pages.ts";

interface PageFile<TFile, TPage> {
	readonly load: () => Promise<TFile>;
	readonly page: (file: TFile) => TPage;
	readonly path: string;
	readonly prerendered?: boolean;
	readonly title?: string;
	readonly who: Who;
}

// A page whose code is loaded once, when somebody goes there or is about to. What links and menus ask of it is known before.
export function onDemand<TFile, TPage, const TTitle extends string | undefined = undefined>(
	file: PageFile<TFile, TPage> & { readonly title?: TTitle },
): TPage & { readonly title?: TTitle };
export function onDemand({ load, page: pageIn, who, ...known }: PageFile<unknown, Page<unknown>>): Page<unknown> {
	let page: Page<unknown> | undefined;
	const loaded = Effect.suspend(() =>
		page === undefined
			? Effect.map(loadCode({ load }), (file) => {
					page = pageIn(file);
					return page;
				})
			: Effect.succeed(page),
	);
	const asked: Effect.Effect<Page<unknown>, unknown> = Effect.catch(loaded, (failure) =>
		Effect.flatMap(isOffline, (offline) => (offline ? Effect.andThen(backOnline, asked) : Effect.fail(failure))),
	);
	const loading = Atom.keepAlive(Atom.make(asked));
	return {
		...known,
		audience: audienceOf(who),
		code: Atom.readable(
			(get) => (page === undefined ? get(loading) : AsyncResult.success<unknown, unknown>(page)),
			(refresh) => refresh(loading),
		),
		load: loaded,
		loaded: () => page,
	};
}
