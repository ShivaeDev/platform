import { useAtomValue } from "@effect/atom-react";
import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { useContext, useEffect } from "react";
import type { Fields, Form } from "@shivaedev/form/shape.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { publishNotice } from "#noticeStore.ts";

const runtime = Atom.runtime(Layer.empty);
const nothing = Atom.make(false);

// A record she opens to change shows other values than the saved ones, so the screen says why and offers the saved ones.
export function useTextFromBefore(form: Form<Fields, unknown, unknown, unknown> | undefined): void {
	const notices = useContext(NoticeContext);
	const fromBefore = useAtomValue(form?.fromBefore ?? nothing);
	useEffect(() => {
		if (form === undefined || !fromBefore) {
			return undefined;
		}
		const action = { label: "Start over", run: Effect.sync(form.revert) };
		return publishNotice(notices, runtime, { action, message: "This is your text from before." }, "success");
	}, [form, fromBefore, notices]);
}
