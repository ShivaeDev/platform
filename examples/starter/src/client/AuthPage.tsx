import type { ReactNode } from "react";

interface AuthPageProps {
	readonly children: ReactNode;
	readonly description?: string;
	readonly title: string;
}

export function AuthPage({ children, description, title }: AuthPageProps) {
	return (
		<main className="mx-auto w-full max-w-md space-y-6 px-4 py-12">
			<h1 className="text-3xl font-semibold">{title}</h1>
			<Description>{description}</Description>
			{children}
		</main>
	);
}

function Description({ children }: { readonly children: string | undefined }) {
	if (children === undefined) {
		return null;
	}
	return <p>{children}</p>;
}
