import type { Page } from "#ui/pages.ts";

// A page together with its own code, once that is there. What an app or a package says about the page wins.
export function wholePage(page: Page<unknown> | undefined): Page<unknown> | undefined {
	return page?.loaded === undefined ? page : { ...page.loaded(), ...page };
}
