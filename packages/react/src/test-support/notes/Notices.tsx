import type { ReactNode } from "react";
import type { SessionRuntime } from "#client/authSession.ts";
import { NoticeHost } from "#client/notices.ts";
import type { UnexpectedFailure } from "#client/unexpectedFailure.ts";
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

export function ShellNotices({ children, className, parts, runtime }: NoticesProps) {
	if (!parts.own.has("notice host in the shell")) {
		return children;
	}
	return (
		<Notices className={className} parts={parts} runtime={runtime}>
			{children}
		</Notices>
	);
}
