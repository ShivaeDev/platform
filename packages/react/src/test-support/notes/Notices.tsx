import type { ReactNode } from "react";
import type { SessionRuntime } from "@shivaedev/client/authSession.ts";
import type { UnexpectedFailure } from "@shivaedev/client/unexpectedFailure.ts";
import { NoticeHost } from "#client/notices.ts";
import { type AppParts, breaks } from "#test/notes/appParts.ts";
import { NoticeCard } from "#test/notes/NoticeCard.tsx";

function failureWords({ kind, message }: UnexpectedFailure) {
	return { message: kind === "unexpected" ? `${message} Your notes are safe.` : message };
}

interface NoticesProps {
	readonly children: ReactNode;
	readonly className: string;
	readonly parts: AppParts;
	readonly runtime: SessionRuntime;
}

export function Notices({ children, className, parts, runtime }: NoticesProps) {
	breaks(parts, "notice host");
	return (
		<NoticeHost className={className} failure={failureWords} render={NoticeCard} runtime={runtime}>
			{children}
		</NoticeHost>
	);
}
