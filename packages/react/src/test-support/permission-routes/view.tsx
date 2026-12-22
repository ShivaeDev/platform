import { CatchBoundary, getRouteApi, RouterProvider, useRouter } from "@tanstack/react-router";
import { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import type { Permission } from "@shivaedev/access/permission.ts";
import { PermissionBoundary, useCan } from "#adapters/permissionBoundary.ts";
import { useSignOut } from "#client/adapters/useSignOut.ts";
import type { permissionApp } from "#test/permission-routes/app.tsx";
import { ReadNotes } from "#test/permission-routes/feature.ts";

type App = ReturnType<typeof permissionApp>;
type Router = App["router"];
const login = getRouteApi<"/login", Router>("/login");

export function Login(): ReactNode {
	const { returnTo } = login.useSearch<Router>();
	const { host, auth, registry } = login.useRouteContext<Router>();
	const router = useRouter<Router>();
	return (
		<main>
			<h1>Sign in</h1>
			<button
				onClick={async () => {
					host.state.role = "reader";
					auth.current = await Effect.runPromise(AtomRegistry.getResult(registry, host.readSession("reader").atom));
					await router.navigate({ href: returnTo ?? "/controls" });
				}}
				type="button"
			>
				Sign in
			</button>
		</main>
	);
}

export function PermissionApp({ app }: { readonly app: App }): ReactNode {
	return (
		<CatchBoundary errorComponent={ApplicationFailure} getResetKey={() => "app"}>
			<RouterProvider router={app.router} />
		</CatchBoundary>
	);
}

function ApplicationFailure() {
	return <h1 data-boundary="application">Application unavailable</h1>;
}

export function SignOutButton({ action }: { readonly action: Atom.AtomResultFn<void, undefined, unknown> }) {
	const signOut = useSignOut(action);
	return (
		<button onClick={signOut.dispatch} type="button">
			Sign out
		</button>
	);
}

export function PermissionRoutes({ children }: { readonly children: ReactNode }) {
	const router = useRouter<Router>();
	return <PermissionBoundary session={router.options.context?.auth.current}>{children}</PermissionBoundary>;
}

function PermittedButton({ label, permission }: { readonly label: string; readonly permission: Permission }) {
	const can = useCan();
	if (!can(permission)) {
		return null;
	}
	return <button type="button">{label}</button>;
}

export function Controls() {
	return (
		<main>
			<h1>Controls</h1>
			<PermittedButton label="Read notes" permission={ReadNotes} />
			<PermittedButton label="Read anyone's notes" permission={ReadNotes.any} />
		</main>
	);
}
