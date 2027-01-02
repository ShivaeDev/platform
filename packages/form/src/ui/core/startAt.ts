import { Effect, Option, Schema, Stream } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { formRef } from "#ui/core/formRef.ts";
import { opensAround } from "#ui/core/opensAround.ts";
import { THERE } from "#ui/schema/caseIn.ts";

// The place may come from a link, so a row never puts the focus on its grip or on "Remove", where Enter would take it out.
const CONTROLS = ["input:not([type=hidden]), textarea, select, [contenteditable]", "button, [tabindex]"];
const WRITTEN = "input, textarea, select, [contenteditable], [contenteditable] *";
const ROW_TOOLS = ".kit-form-row-head";

function controlAt(form: HTMLElement, path: string) {
	const name = CSS.escape(path);
	const named = form.querySelector<HTMLElement>(`[name="${name}"]:checked`) ?? form.querySelector<HTMLElement>(`[name="${name}"]`);
	const ticked = form.querySelector<HTMLElement>(`[name="${CSS.escape(`${path}.${THERE}`)}"]`);
	const place = form.querySelector(`[data-field="${name}"]`);
	return (
		named
		?? ticked
		?? CONTROLS.flatMap((each) => [...(place?.querySelectorAll<HTMLElement>(each) ?? [])]).find((each) => each.closest(ROW_TOOLS) === null)
		?? null
	);
}

function nearest(form: HTMLElement, path: string): string | undefined {
	const names = path.split(".");
	return names
		.map((_, less) => names.slice(0, names.length - less).join("."))
		.find((at) => controlAt(form, at) !== null || form.querySelector(`[data-field="${CSS.escape(at)}"]`) !== null);
}

// The page may point elsewhere while somebody writes here, such as at the next thing that a reviewer said, and their next letter has to go where they
// are. Whoever has pressed something to get there has left the field, and a form that only just opened has put them into its first one itself.
function isWriting(form: HTMLElement, opens: boolean) {
	const { activeElement } = form.ownerDocument;
	return form.contains(activeElement) && activeElement?.matches(WRITTEN) === true && (!opens || form.matches("[data-unsaved]"));
}

function enter(control: HTMLElement) {
	opensAround(control);
	const isTall = control.offsetHeight > window.innerHeight / 2;
	if (isTall && control instanceof HTMLTextAreaElement) {
		control.setSelectionRange(0, 0);
	}
	control.scrollIntoView({ block: isTall ? "start" : "center" });
	control.focus({ preventScroll: true });
}

function arrives(form: HTMLElement, path: string) {
	return Effect.callback<HTMLElement>((resume) => {
		const arrivals = new MutationObserver(() => {
			const control = controlAt(form, path);
			if (control !== null) {
				resume(Effect.succeed(control));
			}
		});
		arrivals.observe(form, { childList: true, subtree: true });
		return Effect.sync(() => arrivals.disconnect());
	}).pipe(
		Effect.raceFirst(
			Stream.runHead(
				Stream.merge(Stream.fromEventListener(form.ownerDocument, "pointerdown"), Stream.fromEventListener(form.ownerDocument, "keydown")),
			).pipe(Effect.as(undefined)),
		),
	);
}

export const startAt = Command.make("Form.startAt", { args: { opens: Schema.Boolean, path: Schema.String }, mode: "switch" }, ({ opens, path }) =>
	Renderer.Refs.use((refs) => refs.lookup(formRef)).pipe(
		Effect.flatMap(
			Option.match({
				onNone: () => Effect.void,
				onSome: (form) =>
					Effect.suspend(() => {
						if (isWriting(form, opens)) {
							return Effect.succeed(null);
						}
						const at = nearest(form, path);
						const control = at === undefined ? undefined : controlAt(form, at);
						return at !== undefined && control === null ? arrives(form, at) : Effect.succeed(control);
					}).pipe(Effect.map((control) => control && enter(control))),
			}),
		),
		Effect.as(Component.noop),
	),
);
