import { Link } from "@tanstack/react-router";
import { AccountSection } from "@shivaedev/react/client/AccountSection.ts";
import { DataSection } from "@shivaedev/react/client/DataSection.ts";

export function AccountScreen() {
	return (
		<main className="mx-auto w-full max-w-2xl space-y-8 px-4 py-12 sm:px-6">
			<header className="space-y-2">
				<h1 className="text-3xl font-semibold tracking-tight">Your account</h1>
				<Link className="inline-block text-sm underline" to="/">
					Back to the app
				</Link>
			</header>
			<AccountSection />
			<DataSection>Your account and everything you saved are removed for good. This cannot be undone.</DataSection>
		</main>
	);
}
