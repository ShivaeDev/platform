import { page } from "@shivaedev/client/ui/page.ts";
import { siteFrame } from "#client/marketing/siteFrame.ts";

const WORDS = "[Placeholder] One sentence on what your app does for the people it serves.";

// Placeholder copy: replace it with the app's own before launch.
export const LandingPage = page("/", {
	description: WORDS,
	frame: siteFrame,
	prerendered: true,
	title: "[Placeholder] Your app",
	view: (h) => h.p(WORDS),
	who: "anybody",
});
