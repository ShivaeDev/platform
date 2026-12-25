import { Link } from "@tanstack/react-router";
import { NotificationSection } from "#client/NotificationSection.ts";
import { useNotificationOffer } from "#client/useNotificationOffer.ts";

export function Settings() {
	return (
		<main>
			<h1>Settings</h1>
			<Link to="/">Your notes</Link>
			<CommentsOffer />
			<NotificationSection />
		</main>
	);
}

function CommentsOffer() {
	const offer = useNotificationOffer("comments");
	if (offer === undefined) {
		return null;
	}
	return (
		<aside>
			<p>Hear it when somebody writes on your note?</p>
			<button disabled={offer.pending} onClick={offer.accept} type="button">
				Yes, tell me
			</button>
			<button disabled={offer.pending} onClick={offer.decline} type="button">
				No thanks
			</button>
		</aside>
	);
}
