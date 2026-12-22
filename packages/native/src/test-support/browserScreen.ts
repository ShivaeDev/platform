import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";

// Drives a screen that a browser shows, where no phone has work to wait for.
export function browserScreen(tell: (line: string) => void) {
	return screenDriver({ act: reactAct, pending: () => false, root: document.body, tell });
}
