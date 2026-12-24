import { RegistryContext } from "@effect/atom-react";
import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { useContext, useEffect, useRef } from "react";
import type { Fields, Form } from "@shivaedev/form/shape.ts";
import { showsCrash } from "#client/crashReports.ts";

interface FormOnScreen {
	// What the form is for. Another one in the same place means that she left this one.
	readonly about: unknown;
	readonly form: Form<Fields, unknown, unknown, unknown> | undefined;
	readonly keepText: boolean | undefined;
}

// A reload or a closed tab takes nothing off the screen, and a crash was not her choice, so only text that she walked away from goes.
export function useTextUntilLeft({ about, form, keepText = false }: FormOnScreen): void {
	const registry = useContext(RegistryContext);
	const router = useRouter<AnyRouter>({ warn: false });
	const formRef = useRef(form);
	const shownRef = useRef<{ readonly about: unknown } | undefined>(undefined);
	useEffect(() => {
		formRef.current = form;
	}, [form]);
	useEffect(() => {
		shownRef.current = { about };
		return () => {
			const left = formRef.current;
			shownRef.current = undefined;
			// Strict mode takes each new screen down once and puts it back at once.
			queueMicrotask(() => {
				const stays = shownRef.current?.about === about || showsCrash(router);
				if (keepText || stays || left === undefined || !registry.getNodes().has(left.submit)) {
					return;
				}
				// A save under way clears its own text, and one that is refused leaves it there to try again.
				if (!registry.get(left.submit).waiting) {
					left.revert();
				}
			});
		};
	}, [about, keepText, registry, router]);
}
