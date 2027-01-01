import { Effect } from "effect";
import { openedApp } from "@shivaedev/test-kits/ui/openedApp.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { McpHost } from "#test/McpHost.ts";
import type { Member } from "#test/team.ts";
import { servedFor } from "#test/ui/adapters/servedFor.ts";
import { site } from "#test/ui/site.ts";

function notices() {
	return [...document.querySelectorAll("[aria-label=Notices] p")].map(({ textContent }) => `\n${textContent}`).join("");
}

// As the build writes it into a finished page. The client reads a plain title only once, and another file may have run before this one.
const namesTheApp = Effect.acquireRelease(
	Effect.sync(() => {
		document.title = "Notes";
		const title = document.querySelector("title");
		title?.setAttribute("data-default", "Notes");
		return title;
	}),
	(title) => Effect.sync(() => title?.removeAttribute("data-default")),
);

export const openProgramPage = Effect.fnUntraced(function* (host: McpHost, person: Member, address: string, tell: (line: string) => void) {
	const visitor = yield* httpVisitor(host.baseUrl, { headers: { cookie: host.team[person].cookie } });
	yield* namesTheApp;
	servedFor(person);
	const opened = yield* openedApp({ app: site(), host: { origin: host.baseUrl }, route: address, visitor });
	opened.view.container.id = "root";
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
