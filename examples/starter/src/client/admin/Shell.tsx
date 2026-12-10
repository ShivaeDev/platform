import { Link } from "@tanstack/react-router";
import type { AdminNavigation, AdminShellProps } from "@shivaedev/admin/client/adminApp.ts";

// The router renders this once around every admin page, so it stays mounted while the viewer moves between pages.
export function AdminShell({ children, pages, title }: AdminShellProps) {
	return (
		<div className="mx-auto grid min-h-screen w-full max-w-7xl content-start gap-6 p-4 sm:p-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
			<aside className="space-y-5">
				<div className="flex items-center justify-between gap-4">
					<Link className="text-xl font-semibold" to="/">
						Your app
					</Link>
				</div>
				<nav aria-label="Administration" className="flex flex-wrap gap-2 lg:flex-col">
					{pages.map((page) => (
						<AdminLink key={page.path} page={page} />
					))}
				</nav>
			</aside>
			<main className="min-w-0 space-y-6">
				<header className="space-y-1">
					<p className="text-muted-foreground text-sm">Administration</p>
					<h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
				</header>
				{children}
			</main>
		</div>
	);
}

function AdminLink({ page }: { readonly page: AdminNavigation }) {
	return (
		<Link activeProps={{ className: "bg-muted font-semibold" }} className="hover:bg-muted rounded-md px-3 py-2 text-sm" to={page.path}>
			{page.title}
		</Link>
	);
}
