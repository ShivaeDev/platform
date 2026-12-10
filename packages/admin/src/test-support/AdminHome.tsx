import { useAdminNavigation } from "#client/adminApp.ts";

// The home lists what useAdminNavigation returns, as an app's own menu would to link to the admin area; it imports no area.
export function AdminHome() {
	const pages = useAdminNavigation();
	return (
		<>
			<h1>{pages.length === 0 ? "Home without admin" : "Home with admin"}</h1>
			<ul aria-label="Admin pages">
				{pages.map((page) => (
					<li key={page.path}>{`${page.title} at ${page.path}`}</li>
				))}
			</ul>
		</>
	);
}
