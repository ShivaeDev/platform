import { Link, useNavigate } from "@tanstack/react-router";
import { TabBar } from "#client/TabBar.ts";

const PATHS = { notes: "/", tags: "/tags" } as const;

// The bar of every screen that belongs to a tab: the app's own links on the web, the phone's bar in the installed app.
interface NotesTabsProps {
	readonly selected: keyof typeof PATHS;
	readonly tagged?: boolean;
	readonly unread?: number;
}

export function NotesTabs({ selected, tagged = false, unread = 0 }: NotesTabsProps) {
	const navigate = useNavigate();
	return (
		<TabBar
			onSelect={(id) => void navigate({ to: PATHS[id] })}
			selected={selected}
			tabs={[
				{
					badge: unread,
					icon: (
						<svg aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
							<rect height="16" width="16" x="4" y="4" />
							<path d="M8 9h8" />
						</svg>
					),
					id: "notes",
					title: "Notes",
				},
				{
					badge: tagged,
					icon: (
						<svg aria-hidden="true" viewBox="0 0 24 24">
							<circle cx="12" cy="12" r="8" />
						</svg>
					),
					id: "tags",
					title: "Tags & lists",
				},
			]}
		>
			<nav>
				<Link to={PATHS.notes}>Notes</Link>
				<Link to={PATHS.tags}>Tags & lists</Link>
			</nav>
		</TabBar>
	);
}
