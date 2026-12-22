import { useRouter, useRouterState } from "@tanstack/react-router";
import { Children, type ReactElement, type ReactNode } from "react";
import { ThemeToggle } from "#client/ThemeToggle.tsx";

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
	const menu = Children.toArray(modules.map((module) => module.menu));
	const overlays = Children.toArray(modules.map((module) => module.overlays));
	const footer = Children.toArray(modules.map((module) => Children.toArray(module.footer)));
	return (
		<>
			<div className="mx-auto w-full max-w-2xl px-4 pt-4 sm:px-6">
				<ThemeToggle />
			</div>
			<MainMenu fullScreen={fullScreen} menu={menu} />
			<Loading pending={pending} />
			{children}
			{overlays}
			<Footer footer={footer} fullScreen={fullScreen} />
		</>
	);
}

function MainMenu({ fullScreen, menu }: { readonly fullScreen: boolean; readonly menu: readonly ReactNode[] }) {
	if (fullScreen || menu.length === 0) {
		return null;
	}
	return <nav aria-label="Main">{menu}</nav>;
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
