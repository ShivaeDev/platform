import { useRouter, useRouterState } from "@tanstack/react-router";
import { Children, type ReactElement, type ReactNode } from "react";
import { MainMenu } from "#client/MainMenu.tsx";
import { ThemeToggle } from "#client/ThemeToggle.tsx";
import { useSignedIn } from "#client/useSignedIn.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly fullScreen?: boolean;
	}
}

export function Shell({ children }: { readonly children: ReactNode }): ReactElement {
	const pending = useRouterState({ select: (state) => state.isLoading });
	const router = useRouter();
	const fullScreen = useRouterState({
		select: (state) =>
			// The first load shows no match until it finishes, so the shell reads the routes that location will show.
			state.matches.length > 0
				? state.matches.some((match) => match.staticData.fullScreen === true)
				: router.getMatchedRoutes(state.location.pathname)[0].some((route) => route.options.staticData?.fullScreen === true),
	});
	const modules = router.options.context?.modules ?? [];
	const links = Children.toArray(modules.map((module) => module.menu));
	const overlays = Children.toArray(modules.map((module) => module.overlays));
	const footer = Children.toArray(modules.map((module) => Children.toArray(module.footer)));
	return (
		<>
			<div className="mx-auto flex w-full max-w-2xl flex-wrap items-center gap-x-5 gap-y-2 px-4 pt-4 sm:px-6">
				<Menu fullScreen={fullScreen} links={links} />
				<div className="ml-auto">
					<ThemeToggle />
				</div>
			</div>
			<Loading pending={pending} />
			{children}
			{overlays}
			<Footer footer={footer} fullScreen={fullScreen} />
		</>
	);
}

function Menu({ fullScreen, links }: { readonly fullScreen: boolean; readonly links: readonly ReactNode[] }) {
	const signedIn = useSignedIn();
	if (fullScreen || !signedIn) {
		return null;
	}
	return <MainMenu links={links} />;
}

function Loading({ pending }: { readonly pending: boolean }) {
	if (!pending) {
		return null;
	}
	return <p role="status">Loading…</p>;
}

function Footer({ footer, fullScreen }: { readonly footer: readonly ReactNode[]; readonly fullScreen: boolean }) {
	if (fullScreen || footer.length === 0) {
		return null;
	}
	return <footer>{footer}</footer>;
}
