import { useRouter, useRouterState } from "@tanstack/react-router";
import { cn } from "cn";
import { Children, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { useComputer } from "@shivaedev/react/client/useComputer.ts";
import { MainMenu } from "#client/MainMenu.tsx";
import { PhoneMenu } from "#client/PhoneMenu.tsx";
import { ThemeToggle } from "#client/ThemeToggle.tsx";
import { useSignedIn } from "#client/useSignedIn.ts";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		readonly fullScreen?: boolean;
	}
}

const AT_THE_LEFT = "fixed inset-y-0 left-0 w-56 flex-col items-stretch overflow-y-auto border-r px-3 pb-4 sm:px-3";

export function Shell({ children }: { readonly children: ReactNode }): ReactElement {
	const pending = useRouterState({ select: (state) => state.isLoading });
	const router = useRouter();
	const signedIn = useSignedIn();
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
	const menu = signedIn && !fullScreen;
	// The admin area brings a menu of its own.
	const inAdmin = useRouterState({ select: ({ location }) => `${location.pathname}/`.startsWith("/admin/") });
	const stands = useComputer() && menu && !inAdmin;
	return (
		<>
			<div className={cn("mx-auto flex w-full max-w-2xl items-center gap-5 px-4 pt-4 sm:px-6", stands && AT_THE_LEFT)}>
				<Menu links={links} shown={menu} stands={stands} />
				<div className={cn("ml-auto", stands && "mt-auto")}>
					<ThemeToggle />
				</div>
			</div>
			<div className={cn(stands && "pl-56")}>
				<Loading pending={pending} />
				{children}
				{overlays}
				<Footer footer={footer} fullScreen={fullScreen} />
			</div>
		</>
	);
}

function Menu({ links, shown, stands }: ComponentProps<typeof MainMenu> & { readonly shown: boolean; readonly stands: boolean }) {
	if (!shown) {
		return null;
	}
	if (stands) {
		return <MainMenu links={links} />;
	}
	return (
		<PhoneMenu>
			<MainMenu links={links} />
		</PhoneMenu>
	);
}

function Loading({ pending }: { readonly pending: boolean }) {
	if (!pending) {
		return null;
	}
	return (
		<p className="bg-primary fixed inset-x-0 top-(--safe-top) z-20 h-0.5 animate-pulse" role="status">
			<span className="sr-only">Loading…</span>
		</p>
	);
}

function Footer({ footer, fullScreen }: { readonly footer: readonly ReactNode[]; readonly fullScreen: boolean }) {
	if (fullScreen || footer.length === 0) {
		return null;
	}
	return <footer>{footer}</footer>;
}
