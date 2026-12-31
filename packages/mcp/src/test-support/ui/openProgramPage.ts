import { Effect } from "effect";
import { openedApp } from "@shivaedev/test-kits/ui/openedApp.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";
import { site } from "#test/ui/site.ts";

// Beside the page stands the corner that tells how a press went.
function notices() {
	return [...document.querySelectorAll("[aria-label=Notifications] p")].map(({ textContent }) => `\n${textContent}`).join("");
}

export const openProgramPage = Effect.fnUntraced(function* (host: McpHost, person: Member, address: string, tell: (line: string) => void) {
	const visitor = yield* httpVisitor(host.baseUrl, { headers: { cookie: host.team[person].cookie } });
	document.title = "Notes";
	const opened = yield* openedApp({ app: site(), host: { origin: host.baseUrl }, route: address, visitor });
	const screen = opened.driver(tell);
	// A link that the app did not draw is followed inside it as well.
	const leavesAndReturns = Effect.gen(function* () {
		const link = Object.assign(document.createElement("a"), { href: "/connected-apps", textContent: "Elsewhere" });
		opened.view.container.append(link);
		yield* screen.click({ name: "Elsewhere", role: "link" });
		yield* screen.settle();
		link.remove();
		opened.history.go(-1);
		yield* screen.settle();
	});
	return { ...screen, leavesAndReturns, text: () => `${screen.text("main")}${notices()}` };
});
