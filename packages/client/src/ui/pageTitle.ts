import { Result } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { missingOf } from "#ui/missingOf.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import { pageAnswers } from "#ui/pageAnswers.ts";
import type { AnyPages, ShownProps } from "#ui/shownPage.ts";
import { wholePage } from "#ui/wholePage.ts";

// What a page is called: at once where its name is fixed, and else once its queries have answered.
export function pageTitle(pages: AnyPages) {
	return UiAtom.family(
		Atom.family(({ as, gone, route }: ShownProps): Atom.Atom<string> => {
			const code = pages[as]?.code;
			const answers = Atom.make((get) => {
				if (code !== undefined) {
					get(code);
				}
				return pageAnswers(wholePage(pages[as]), route);
			});
			return Atom.make((get) => {
				const reads = get(answers);
				const page = wholePage(pages[as]);
				const fixed = gone === true ? missingOf(page, route)?.title : page?.title;
				if (fixed !== undefined || page?.titled === undefined) {
					return fixed ?? "";
				}
				const { titled } = page;
				const now = reads && get(reads);
				if (now?._tag === "Read") {
					return Result.getOrElse(
						Result.try(() => titled(now.values, route)),
						() => NOT_OPENED,
					);
				}
				return now?._tag === "Reading" ? "" : NOT_OPENED;
			}).pipe(Atom.setIdleTTL(0));
		}),
		{ name: "PageTitle" },
	);
}
