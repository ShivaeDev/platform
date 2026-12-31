// Both, spaces/client/LeaveDialog.tsx. A button that asks before something is gone for good. The apps have about twenty of these.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { LogOutIcon } from "@shivaedev/icon/LogOutIcon.ts";
import { Button } from "#Button.ts";
import { api } from "#test/uses/api.ts";

interface Space<M> {
	readonly id: string;
	readonly members: number;
	readonly name: string;
	readonly onLeft: M;
}

export function LeaveSpace<M>(h: Html.H<M>, { id, members, name, onLeft }: Space<M>) {
	return Button(h, "Leave", {
		asks: {
			cancel: "Stay",
			confirm: "Leave space",
			description:
				members <= 1
					? "You are the only member, so the space and everything in it is deleted."
					: "Your answers here are deleted. Items you added stay.",
			title: `Leave “${name}”?`,
		},
		icon: LogOutIcon,
		onDone: onLeft,
		runs: send(api.spaces.leave, { id }),
		size: "sm",
		variant: "ghost",
	});
}
