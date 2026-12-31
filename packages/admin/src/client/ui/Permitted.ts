import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { Permission } from "@shivaedev/access/permission.ts";
import { can } from "@shivaedev/client/can.ts";
import { Session } from "@shivaedev/client/ui/Session.ts";

// Draws a part of a page, and reads what that part reads, only for whoever has the permission.
export const Permitted = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "AdminPermitted",
	props: Schema.Struct({ permission: Permission }),
	reads: { session: Session },
	slots: ["otherwise", "part"],
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.div.attr("style", "display:contents").children(can(h.reads.session, h.props.permission) ? h.slots.part : h.slots.otherwise),
});
