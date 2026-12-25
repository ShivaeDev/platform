import type { ReactNode } from "react";

interface ConfirmFrameProps {
	readonly children: ReactNode;
	readonly description: string;
	readonly title: string;
}

export function ConfirmFrame({ children, description, title }: ConfirmFrameProps) {
	return (
		<main>
			<h1>{title}</h1>
			<section aria-label="What happened">{description}</section>
			{children}
		</main>
	);
}
