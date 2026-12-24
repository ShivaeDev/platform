import { Link, Outlet, useLocation, useMatches } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

export interface AdminNavigation {
	readonly path: string;
	readonly title: string;
}

interface AdminFrameProps {
	readonly pages: readonly AdminNavigation[];
}

function useTitle(): string {
	return useMatches({ select: (matches) => matches.findLast((match) => match.staticData.title !== undefined)?.staticData.title ?? "" });
}

export function AdminFrame({ pages }: AdminFrameProps) {
	return (
		<div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,1fr)] content-start lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-12 lg:px-8">
			<aside className="px-4 pt-3 lg:sticky lg:top-0 lg:self-start lg:px-0 lg:pt-8">
				<Link className="text-muted-foreground hover:text-foreground inline-flex min-h-10 items-center gap-2 text-sm" to="/">
					<span aria-hidden>←</span>
					Back to the app
				</Link>
				<AdminMenu pages={pages} />
			</aside>
			<main className="min-w-0 space-y-6 px-4 pt-6 pb-12 lg:px-0 lg:pt-8">
				<header>
					<ParentLink pages={pages} />
					<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{useTitle()}</h1>
				</header>
				<Outlet />
			</main>
		</div>
	);
}

function AdminMenu({ pages }: AdminFrameProps) {
	const { pathname } = useLocation();
	const menuRef = useRef<HTMLElement>(null);
	// On a phone the menu is one row that scrolls sideways, so the page that is open could be outside of it.
	useEffect(() => {
		menuRef.current?.querySelector(`[aria-current="page"][href="${CSS.escape(pathname)}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
	}, [pathname]);
	return (
		<nav aria-label="Administration" className="-mx-4 overflow-x-auto border-b px-4 lg:mx-0 lg:mt-3 lg:border-0 lg:px-0" ref={menuRef}>
			<ul className="flex gap-5 lg:flex-col lg:gap-1">
				{pages.map((page) => (
					<li key={page.path}>
						<Link
							activeProps={{ className: "text-foreground border-primary font-medium lg:bg-muted" }}
							className="hover:text-foreground lg:hover:bg-muted flex min-h-11 items-center border-b-2 text-sm whitespace-nowrap lg:min-h-9 lg:rounded-md lg:border-b-0 lg:px-3"
							inactiveProps={{ className: "text-muted-foreground border-transparent" }}
							to={page.path}
						>
							{page.title}
						</Link>
					</li>
				))}
			</ul>
		</nav>
	);
}

function ParentLink({ pages }: AdminFrameProps) {
	const { pathname } = useLocation();
	const parent = pages.find(({ path }) => pathname.startsWith(`${path}/`));
	if (parent === undefined) {
		return null;
	}
	return (
		<Link className="text-muted-foreground hover:text-foreground mb-2 inline-flex min-h-8 items-center gap-2 text-sm" to={parent.path}>
			<span aria-hidden>←</span>
			{parent.title}
		</Link>
	);
}
