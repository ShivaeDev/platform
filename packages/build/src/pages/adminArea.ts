import { importOf } from "#importOf.ts";
import { addressShape } from "#pages/sharedAddress.ts";
import type { WrittenPage } from "#pages/written.ts";

export const ADMIN_CONTRACTS = importOf("@shivaedev/admin/adminContracts.ts", "adminContracts");
export const ADMIN_ROUTES = importOf("@shivaedev/admin/adminRoutes.ts", "adminRoutes");
export const WITH_ADMIN = importOf("@shivaedev/admin/client/ui/withAdmin.ts", "withAdmin");

export const READY: Readonly<Record<string, { readonly path: string; readonly who: string }>> = {
	AdminErrorsPage: { path: "/admin/errors", who: "ReadErrors" },
	AdminJobsPage: { path: "/admin/jobs", who: "ReadJobs" },
	AdminOverviewPage: { path: "/admin/overview", who: "ReadUsage" },
	AdminPersonPage: { path: "/admin/users/:userId", who: "ReadUsers" },
	AdminSessionsPage: { path: "/admin/sessions", who: "ManageSessions" },
	AdminUsersPage: { path: "/admin/users", who: "ReadUsers" },
};
const NAMES = new Map(Object.entries(READY).map(([name, { path }]) => [addressShape({ address: path }), name]));

export function namesRoles(text: string): boolean {
	return text.includes("@shivaedev/access/roleSet.ts");
}

// A page of the app at the address of a ready one takes its place, and what leads to the ready one leads there.
export function namesOf(page: Pick<WrittenPage, "address" | "name">): readonly string[] {
	const ready = NAMES.get(addressShape(page));
	return ready === undefined || ready === page.name ? [page.name] : [page.name, ready];
}

function faultOf({ address, name, title, who }: WrittenPage): string | undefined {
	if (name === "AdminPage" || address === "/admin") {
		return "stands where /admin leads each person to the first page they may open; give it a name and an address of its own, such as /admin/statistics";
	}
	const ready = READY[name];
	if (ready !== undefined && addressShape({ address: ready.path }) !== addressShape({ address })) {
		return `has the name of the ready page at ${ready.path}; give it another name, or that address to take its place`;
	}
	if (!address.startsWith("/admin/")) {
		return undefined;
	}
	if (!who.some((part) => typeof part !== "string")) {
		return "is an admin page; say which permission opens it, such as who: ReadStatistics";
	}
	const replaced = READY[NAMES.get(addressShape({ address })) ?? ""];
	// A page about training sessions would otherwise take the place of the signed-in ones without a word.
	if (replaced !== undefined && !who.some((part) => typeof part !== "string" && part.imported === replaced.who)) {
		return `stands at the address of a ready page; give it another address, or who: ${replaced.who} to take its place`;
	}
	return title || /\/[:*]/u.test(address) ? undefined : 'stands in the admin menu by its title; write it as text, such as title: "Statistics"';
}

function faultWithoutRoles({ address }: WrittenPage): string | undefined {
	return address === "/admin" || address.startsWith("/admin/")
		? "is an admin page, and nobody can open one until accounts have roles; list yours with roleSet from @shivaedev/access/roleSet.ts, or give it another address"
		: undefined;
}

export function adminFaults(pages: readonly WrittenPage[], place: (file: string) => string, hasRoles: boolean): readonly string[] {
	return pages.flatMap((page) => {
		const fault = hasRoles ? faultOf(page) : faultWithoutRoles(page);
		return fault === undefined ? [] : [`${place(page.file)}: ${page.name} ${fault}`];
	});
}
