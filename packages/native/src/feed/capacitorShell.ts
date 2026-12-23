import type { PageRelease } from "#feed/PageRelease.ts";

// The major version of Capacitor whose native code this package's page speaks to.
export const CAPACITOR = 9;

// Store builds with Capacitor 8 read only minimumBuild. No build has this number, so each of them keeps its page and says that it is too old.
export const NO_BUILD = { android: Number.MAX_SAFE_INTEGER, ios: Number.MAX_SAFE_INTEGER } as const;

const FIRST_CAPACITOR = 8;

export function shellOf({ minimumBuild, shell }: Pick<PageRelease, "minimumBuild" | "shell">) {
	return shell ?? { capacitor: FIRST_CAPACITOR, minimumBuild };
}
