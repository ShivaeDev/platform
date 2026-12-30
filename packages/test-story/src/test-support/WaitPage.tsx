import { useState } from "react";
import { createPortal } from "react-dom";

const AUTH_URL = "https://identity.test/authorize?client=screen";

function SavedAccount({ ready }: { readonly ready: boolean }) {
	if (!ready) {
		return null;
	}
	return (
		<section>
			<p className="ready">
				Ready <em>now</em>
			</p>
			<div role="alert">
				Account <strong>saved</strong>
			</div>
		</section>
	);
}

function PreferencesDialog({
	onClose,
	onSave,
	open,
}: {
	readonly onClose: () => void;
	readonly onSave: (preferences: string) => void;
	readonly open: boolean;
}) {
	const [plan, setPlan] = useState("free");
	if (!open) {
		return null;
	}
	return createPortal(
		<section aria-label="Preferences" role="dialog">
			<form
				aria-label="Preferences form"
				method="post"
				onSubmit={(event) => {
					event.preventDefault();
					onSave(`${new FormData(event.currentTarget).get("city")}: ${plan}`);
				}}
			>
				<input aria-label="City" name="city" />
				<select aria-label="Plan" onChange={(event) => setPlan(event.currentTarget.value)} value={plan}>
					<option value="free">Free</option>
					<option value="team">Team</option>
				</select>
				<output aria-label="Chosen plan">{plan}</output>
				<button type="submit">Apply</button>
			</form>
			<button onClick={onClose} type="button">
				Close
			</button>
		</section>,
		document.body,
	);
}

export function WaitPage() {
	const [notice, setNotice] = useState(true);
	const [ready, setReady] = useState(false);
	const [open, setOpen] = useState(false);
	const [saved, setSaved] = useState("Unsaved");
	return (
		<main>
			<p className="notice" hidden={!notice}>
				Working
			</p>
			<p hidden>Ready now</p>
			<SavedAccount ready={ready} />
			<p>Draft</p>
			<p>Draft</p>
			<button onClick={() => setNotice(false)} type="button">
				Hide
			</button>
			<button onClick={() => setReady(true)} type="button">
				Reveal
			</button>
			<button onClick={() => setOpen(true)} type="button">
				Preferences
			</button>
			<button
				onClick={() => {
					window.location.href = "/inside";
				}}
				type="button"
			>
				Internal page
			</button>
			<button onClick={() => window.location.assign(AUTH_URL)} type="button">
				Sign in
			</button>
			<output aria-label="Saved preferences">{saved}</output>
			<PreferencesDialog onClose={() => setOpen(false)} onSave={setSaved} open={open} />
		</main>
	);
}
