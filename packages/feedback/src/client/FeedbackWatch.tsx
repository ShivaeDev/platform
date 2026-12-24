import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Effect } from "effect";
import { useContext, useEffect, useRef, useState } from "react";
import { recordStep } from "@shivaedev/contract/lastSteps.ts";
import type { ModuleConnection } from "@shivaedev/react/client/module.ts";
import { NoticeContext } from "@shivaedev/react/client/NoticeContext.ts";
import { publishNotice } from "@shivaedev/react/noticeStore.ts";
import { PermissionContext } from "@shivaedev/react/PermissionContext.ts";
import { FeedbackDialog } from "#client/FeedbackDialog.tsx";
import { watchPresses } from "#client/watchPresses.ts";
import { pagePattern } from "#client/whatGoesAlong.ts";

// Stays on every page of a signed-in person, remembers which pages they came through and makes the offer.
export function FeedbackWatch({ runtime }: Pick<ModuleConnection, "runtime">) {
	const session = useContext(PermissionContext)?.session;
	if (session === undefined || session === null) {
		return null;
	}
	return <Watch runtime={runtime} />;
}

function Watch({ runtime }: Pick<ModuleConnection, "runtime">) {
	const [open, setOpen] = useState(false);
	const router = useRouter<AnyRouter>();
	const notices = useContext(NoticeContext);
	const offeredRef = useRef(false);
	useEffect(() => {
		recordStep(pagePattern(router));
		return router.subscribe("onResolved", () => recordStep(pagePattern(router)));
	}, [router]);
	useEffect(
		() =>
			watchPresses(() => {
				if (offeredRef.current) {
					return;
				}
				offeredRef.current = true;
				const run = Effect.sync(() => {
					setOpen(true);
					dismiss?.();
				});
				const offer = {
					about: "feedback",
					action: { label: "Tell us", run },
					expiresIn: "20 seconds",
					message: "Is something not working?",
				} as const;
				const dismiss = publishNotice(notices, runtime, offer, "success");
			}),
		[notices, runtime],
	);
	return <FeedbackDialog onClose={() => setOpen(false)} open={open} />;
}
