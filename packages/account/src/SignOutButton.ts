import { Schema } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { Command, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { SignOut } from "@shivaedev/client/ui/SignOut.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";

const Message = UiSchema.TaggedEnum({ Pressed: {}, Stayed: {} });

const leaves = SignOut.make().pipe(Command.match({ onFailure: () => Message.Stayed(), onSuccess: () => Message.Stayed() }));

const Leaves = Html.component({
	message: Message,
	model: Schema.Struct({ is: Schema.Literals(["here", "leaving", "stillHere"]) }),
	name: "SignOutButton",
}).make({
	init: () => ({ is: "here" }),
	update: {
		Pressed: ($) => ($.model.is === "leaving" ? $.model : $.set({ is: "leaving" }).run(leaves)),
		Stayed: ($) => $.set({ is: "stillHere" }),
	},
	view: (h, { is }) =>
		Stack(h).children(
			Button(h, { variant: "outline" })
				.attr("aria-disabled", is === "leaving" ? "true" : undefined)
				.on("click", Message.Pressed())
				.children(is === "leaving" ? "Signing out…" : "Sign out"),
			is === "stillHere" && h.p.class("kit-error").attr("role", "alert").children("Could not sign out. Try again."),
		),
});

// For the menu of the app. The person's page goes as soon as the server has signed them out.
export const SignOutButton: <M>(h: Html.H<M>, placed: { readonly key?: string }) => View.Content<M, AtomRegistry | SignOut> = Leaves;
