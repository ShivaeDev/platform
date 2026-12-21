import { haptics } from "#client/parts/haptics.ts";
import { push } from "#client/parts/push.ts";
import { storeUpdates } from "#client/parts/storeUpdates.ts";
import { tabBar } from "#client/parts/tabBar.ts";
import { updates } from "#client/parts/updates.ts";
import { startNative } from "#client/startNative.ts";
import { defineNativeApp } from "#defineNativeApp.ts";
import type { NativeApp } from "#NativeApp.ts";
import { notes } from "#test/notes.ts";

function render() {
	return "rendered";
}

const plain = defineNativeApp(notes.app);
const feeling = defineNativeApp({ ...notes.app, parts: { haptics: true } });
const widened: NativeApp = feeling;
const everything = defineNativeApp({ ...notes.app, parts: notes.parts });

startNative(plain, render);
startNative(feeling, render, { haptics });
startNative(everything, render, { haptics, push, storeUpdates, tabBar, updates });

// @ts-expect-error The declaration names a part that the phone's entry does not start.
startNative(feeling, render);

// @ts-expect-error The declaration names five parts and the phone's entry starts two.
startNative(everything, render, { haptics, storeUpdates });

// @ts-expect-error The phone's entry starts a part that the declaration does not name.
startNative(feeling, render, { haptics, storeUpdates });

// @ts-expect-error An app without parts starts none.
startNative(plain, render, { haptics });

// @ts-expect-error Each part stands under its own name.
startNative(feeling, render, { haptics: storeUpdates });

// @ts-expect-error A declaration whose type forgot its parts cannot say which ones to start.
startNative(widened, render);
