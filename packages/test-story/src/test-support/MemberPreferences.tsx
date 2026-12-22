import { type HTMLAttributes, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import type { MemberScreen } from "#server/adapters/memberScreens.ts";

export type DialogKind = "native" | "dialog" | "alertdialog";
export type PortalTarget = "member" | "body";

function PreferencesDialog({
	attributes,
	children,
	kind,
	open,
}: {
	readonly attributes: HTMLAttributes<HTMLElement>;
	readonly children: ReactNode;
	readonly kind: DialogKind;
	readonly open: boolean;
}) {
	if (kind === "native") {
		return (
			<dialog {...attributes} open={open}>
				{children}
			</dialog>
		);
	}
	if (!open) {
		return null;
	}
	return (
		<section {...attributes} role={kind}>
			{children}
		</section>
	);
}

export function MemberPreferences({
	member,
	kind,
	portalTarget,
}: {
	readonly member: MemberScreen;
	readonly kind: DialogKind;
	readonly portalTarget: PortalTarget;
}) {
	const [open, setOpen] = useState(false);
	const [saved, setSaved] = useState(false);
	const id = `${member.name}-preferences`;
	const attributes = { "aria-label": portalTarget === "body" ? "Preferences" : `${member.name}'s preferences`, "data-owner": member.name, id };
	return (
		<main>
			<button aria-controls={id} onClick={() => setOpen(true)} type="button">
				Preferences
			</button>
			<output>{saved ? "Saved" : "Unsaved"}</output>
			{createPortal(
				<PreferencesDialog attributes={attributes} kind={kind} open={open}>
					<p>{member.name}'s private preferences</p>
					<button onClick={() => setSaved(true)} type="button">
						Confirm
					</button>
					<button onClick={() => setOpen(false)} type="button">
						Dismiss {member.name}
					</button>
				</PreferencesDialog>,
				portalTarget === "body" ? document.body : member.root,
			)}
		</main>
	);
}
