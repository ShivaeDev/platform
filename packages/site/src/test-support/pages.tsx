import { AppFrame } from "#AppFrame.ts";
import { Closing, Opening, Point, Points, SiteFooter, SiteHeader } from "#landing.ts";

export function AppPage() {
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

export function FrontPage() {
	return (
		<>
			<SiteHeader>Notes</SiteHeader>
			<Opening
				actions={<a href="/sign-up">Start</a>}
				picture={<div data-name="picture" style={{ height: "30rem" }} />}
				text="Write it down once and find it on every device."
				title="Notes that stay with you"
			/>
			<Points title="What it does">
				<Point picture={<div style={{ height: "4rem" }} />} title="Write">
					Write a note
				</Point>
				<Point picture={<div style={{ height: "4rem" }} />} title="Share">
					Share a note
				</Point>
			</Points>
			<Closing title="Ready?">
				<a href="/sign-up">Start</a>
			</Closing>
			<SiteFooter>Privacy</SiteFooter>
		</>
	);
}
