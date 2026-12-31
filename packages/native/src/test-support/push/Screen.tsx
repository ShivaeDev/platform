import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { askForPush, type PushPermission, pushPermission } from "#client/pushPermission.ts";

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

// The settings of the notes app, the same on the web and on a phone.
export function PushScreen() {
	const permission = useAtomValue(pushPermission);
	const { cause, dispatch } = useAction(askForPush);
	return (
		<main>
			<output>{wording(permission)}</output>
			<button onClick={() => dispatch()} type="button">
				Remind me
			</button>
			<p role="status">{Option.isSome(cause) ? "That did not work" : ""}</p>
		</main>
	);
}
