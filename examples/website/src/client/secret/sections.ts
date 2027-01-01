import { Mount, type View } from "effect/ui";
import { Html, HtmlMount } from "effect/ui/html";
import { groundStrip } from "#client/scenes/sections.ts";
import type { SHEETS } from "#modules/chalk/shapes.ts";

type Sheet = (typeof SHEETS)[number];

export const SecretSection = Html.ref("Secret", "section");

interface SecretSectionsProps<M, ContentServices, SheetServices> {
	readonly isSecretFound: boolean;
	readonly onVisibilityChange: (isVisible: boolean) => M;
	readonly renderSheet: (sheet: Sheet) => View.Content<M, SheetServices>;
	readonly secret: View.Content<M, ContentServices>;
	readonly tunnel: View.Content<M, ContentServices>;
}

// The two sections that the page adds at its end once a visitor has drawn a flower: the secret, and the tunnel in which a janitor removes old chalk.
// `onVisibilityChange` makes the message for when the secret scrolls into view or out of it, and `isSecretFound` says that the visitor has seen it.
// Each section is words beside a drawing ("stage"). `renderSheet` renders the visitors' chalk over one of the two.
export function secretSections<M, ContentServices, SheetServices>(
	h: Html.H<M>,
	{ isSecretFound, onVisibilityChange, secret, renderSheet, tunnel }: SecretSectionsProps<M, ContentServices, SheetServices>,
) {
	const visibilityMarker = h.span.class("visibility-marker").onMount(HtmlMount.OnScreen({}).pipe(Mount.map(onVisibilityChange)));
	return [
		h.section
			.key("secret")
			.ref(SecretSection)
			.class("scene", "secret", isSecretFound && "is-found")
			.children(groundStrip(h, "edge"), groundStrip(h, "ground"), secret, visibilityMarker, renderSheet("secret-words"), renderSheet("secret-stage")),
		h.section.key("tunnel").class("scene", "tunnel").children(tunnel, renderSheet("tunnel-words"), renderSheet("tunnel-stage")),
	];
}
