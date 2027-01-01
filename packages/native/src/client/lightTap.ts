import { phoneHaptics } from "#client/phoneHaptics.ts";

// Any screen may call this, because only an installed app with the haptics part gives the tap.
export function lightTap(): void {
	phoneHaptics()?.tap();
}
