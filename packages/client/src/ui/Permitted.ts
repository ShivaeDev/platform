import { Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Permission } from "@shivaedev/access/permission.ts";
import { can } from "#can.ts";
import type { ForHolder, Granted } from "#ui/needs.ts";
import { Session } from "#ui/Session.ts";

const Shown = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Permitted",
	props: Schema.Struct({ permission: Permission }),
	reads: { session: Session },
	slots: ["otherwise", "part"],
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.div.attr("style", "display:contents").children(can(h.reads.session, h.props.permission) ? h.slots.part : h.slots.otherwise),
});

interface Placed<TPermission, C, M> {
	readonly key?: string | undefined;
	readonly otherwise?: View.Content<M>;
	readonly part: C;
	readonly permission: TPermission;
}

type Rest<R, TPermission> = Exclude<R, ForHolder<Granted<TPermission>>>;

// Draws a part, and reads what that part reads, only for whoever has the permission.
export function Permitted<M, const TPermission extends Permission, C extends View.Content<M, unknown>>(
	h: Html.H<M>,
	placed: Placed<TPermission, C, M>,
): View.Content<M, Rest<View.Requirements<C>, TPermission>>;
export function Permitted<M>(h: Html.H<M>, { key, otherwise = h.span.attr("hidden", ""), part, permission }: Placed<Permission, View.Content<M>, M>) {
	return Shown(h, { key, props: { permission }, slots: { otherwise, part } });
}
