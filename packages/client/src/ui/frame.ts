import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Titled } from "#ui/PageDefinition.ts";
import type { Drawn } from "#ui/pages.ts";

type Draws<F, TAt> = (h: Html.H<never>, page: Drawn, at: TAt) => F;

// What stands around several pages. It names the types, so the app's own file need not.
export function frame<F extends View.Content<never, unknown>, TAt = Titled>(draw: Draws<F, TAt>): Draws<F, TAt> {
	return draw;
}
