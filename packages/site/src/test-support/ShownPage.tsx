import { AppFrame } from "#AppFrame.ts";
import { Opening, Scene, SiteFooter, SiteHeader } from "#landing.ts";

function AppPage() {
	return (
		<>
			<main>
				<div data-name="notes" style={{ height: "200rem" }} />
			</main>
			<nav>
				<a href="/new">New</a>
			</nav>
			<AppFrame />
		</>
	);
}

function FrontPage() {
	return (
		<>
			<SiteHeader>Notes</SiteHeader>
			<Opening
				actions={<a href="/sign-up">Start</a>}
				picture={<div data-name="picture" style={{ height: "30rem" }} />}
				title="Notes that stay with you"
			/>
			<Scene picture={<svg aria-label="A pen" role="img" />} title="Write." />
			<Scene picture={<svg aria-label="Two readers" role="img" />} title="Share." />
			<SiteFooter>Privacy</SiteFooter>
		</>
	);
}

export function ShownPage({ path }: { readonly path: string }) {
	if (path === "/app") {
		return <AppPage />;
	}
	return <FrontPage />;
}
