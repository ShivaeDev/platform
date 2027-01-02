import { Schema } from "effect";
import { UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import { type PushPermission, pushPermission } from "#client/pushPermission.ts";
import { askPerson, phoneFails } from "#client/ui/commands.ts";

function told(registration: PushRegistration): string {
	const { key, platform, token } = registration;
	return [
		platform,
		token,
		key,
		...(registration.platform === "ios"
			? [registration.apns, ...(registration.starts === undefined ? [] : [registration.starts ?? "stands nowhere"])]
			: []),
	].join(" ");
}

function wording(permission: PushPermission): string {
	switch (permission.status) {
		case "denied":
			return "Notifications are off in the phone's settings";
		case "off":
			return "No notifications yet";
		case "on":
			return told(permission.registration);
		case "unavailable":
			return "No notifications here";
	}
}

const Permission = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Permission",
	reads: { permission: UiAtom.share(pushPermission, { name: "Permission" }) },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.output(wording(h.reads.permission)),
});

// The settings of the notes app, the same on the web and on a phone.
export function PushScreen<M>(h: Html.H<M>) {
	return h.div(Permission(h, {}), Button(h, "Remind me", { runs: send(askPerson, {}, phoneFails) }));
}
