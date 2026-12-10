import { Link } from "@tanstack/react-router";
import type { AdminShellProps } from "#client/adminApp.ts";

export function AdminShell({ children, pages, title }: AdminShellProps) {
	return (
		<div data-admin-shell="true">
			<nav aria-label="Admin">
				{pages.map((page) => (
					<Link key={page.path} to={page.path}>
						{page.title}
					</Link>
				))}
			</nav>
			<output aria-label="Admin title">{title}</output>
			{children}
		</div>
	);
}
