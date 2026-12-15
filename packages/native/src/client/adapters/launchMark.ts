import { Effect } from "effect";

const LAUNCH_HANDLED = "@shivaedev/native/launch-handled";

// Whether a page of this run has handled the link that launched the app. The phone drops the mark when it ends the app, so a page without
// it is the first since the app started.
export const launchHandled = Effect.sync(() => window.sessionStorage.getItem(LAUNCH_HANDLED) !== null);

export const handleLaunch = Effect.sync(() => window.sessionStorage.setItem(LAUNCH_HANDLED, "true"));

export const leaveLaunchToThisPage = Effect.sync(() => window.sessionStorage.removeItem(LAUNCH_HANDLED));
