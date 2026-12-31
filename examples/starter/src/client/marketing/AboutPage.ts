import { page } from "@shivaedev/client/ui/page.ts";
import { siteFrame } from "#client/marketing/siteFrame.ts";

const WORDS = "[Placeholder] Who makes this app and why.";

export const AboutPage = page("/about", {
	description: WORDS,
	frame: siteFrame,
	prerendered: true,
	title: "About",
	view: (h) => h.p(WORDS),
	who: "anybody",
});
