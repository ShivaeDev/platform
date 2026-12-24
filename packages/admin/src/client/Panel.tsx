import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface PanelProps {
	readonly children: ReactNode;
	readonly note?: string;
	readonly path?: string;
	readonly title: string;
}

export function Panel({ children, note, path, title }: PanelProps) {
	return (
		<section aria-label={title} className="bg-card min-w-0 rounded-lg border p-4 sm:p-5">
			<header className="mb-4 flex items-baseline justify-between gap-4">
				<h2 className="font-semibold">{title}</h2>
				<p className="text-muted-foreground text-right text-xs">{note}</p>
				<PanelLink path={path} title={title} />
			</header>
			{children}
		</section>
	);
}

function PanelLink({ path, title }: { readonly path: string | undefined; readonly title: string }) {
	if (path === undefined) {
		return null;
	}
	return (
		<Link aria-label={`${title}: open the page`} className="text-muted-foreground hover:text-foreground text-sm" to={path}>
			Open →
		</Link>
	);
}
