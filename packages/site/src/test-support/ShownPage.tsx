import { Opening, Scene, SiteFooter, SiteHeader } from "#landing.ts";

export function ShownPage() {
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
