import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type LoadingIndicator = "status" | "busy" | "root busy" | "text" | "text dots" | "dialog" | "native dialog" | "closed dialog" | "none";

function LoadingNotice({ hidden, indicator, ready }: { readonly hidden: boolean; readonly indicator: LoadingIndicator; readonly ready: boolean }) {
	if (ready) {
		return null;
	}
	switch (indicator) {
		case "dialog":
			return createPortal(
				<section hidden={hidden} role="dialog">
					Preparing
				</section>,
				document.body,
			);
		case "native dialog":
		case "closed dialog":
			return createPortal(
				<dialog hidden={hidden} open={indicator === "native dialog"}>
					Loading…
				</dialog>,
				document.body,
			);
		case "status":
		case "busy":
			return (
				<p aria-busy={indicator === "busy" || undefined} hidden={hidden} role={indicator === "status" ? "status" : undefined}>
					Preparing
				</p>
			);
		case "text":
		case "text dots":
			return <p hidden={hidden}>{indicator === "text" ? "Loading…" : "Loading..."}</p>;
		case "root busy":
		case "none":
			return null;
	}
}

function SaveControl({ missing, onSave, ready }: { readonly missing: boolean; readonly onSave: () => void; readonly ready: boolean }) {
	if (!ready || missing) {
		return null;
	}
	return (
		<button onClick={onSave} type="button">
			Save
		</button>
	);
}

export function LoadingPage({
	onReady,
	indicator,
	hidden = false,
	missing = false,
}: {
	readonly onReady: (ready: () => void) => () => void;
	readonly hidden?: boolean;
	readonly indicator: LoadingIndicator;
	readonly missing?: boolean;
}) {
	const [ready, setReady] = useState(false);
	const [saved, setSaved] = useState(false);
	useEffect(() => onReady(() => setReady(true)), [onReady]);
	return (
		<main aria-busy={(indicator === "root busy" && !ready) || undefined}>
			<LoadingNotice hidden={hidden} indicator={indicator} ready={ready} />
			<label>
				Search
				<input />
			</label>
			<section className="controls">
				<SaveControl missing={missing} onSave={() => setSaved(true)} ready={ready} />
			</section>
			<p>{saved ? "Saved" : "Unsaved"}</p>
		</main>
	);
}
