import { Option } from "effect";
import { createElement, Fragment, type ReactNode } from "react";
import { AdminButton } from "#client/AdminButton.tsx";

export interface PagerProps<A> {
	readonly change: (cursors: readonly A[]) => void;
	readonly cursors: readonly A[];
	readonly next: Option.Option<A>;
	readonly pending: boolean;
}

export function Pager<A>({
	change,
	children,
	cursors,
	next,
	nextLabel,
	pending,
	previousLabel,
}: PagerProps<A> & { readonly children?: ReactNode; readonly nextLabel: string; readonly previousLabel: string }) {
	return createElement(
		Fragment,
		null,
		createElement(AdminButton, { disabled: cursors.length === 0 || pending, onClick: () => change(cursors.slice(0, -1)) }, previousLabel),
		children,
		createElement(
			AdminButton,
			{
				disabled: Option.isNone(next) || pending,
				onClick: () => {
					Option.map(next, (cursor) => change([...cursors, cursor]));
				},
			},
			nextLabel,
		),
	);
}
