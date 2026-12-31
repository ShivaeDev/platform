import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Redacted } from "effect";
import type { ReactNode } from "react";
import { pageForRefusal } from "@shivaedev/client/ways/pageForRefusal.ts";
import { useField } from "@shivaedev/form/react.ts";
import { NoFields, PasswordProof } from "#client/account/fields.ts";
import type { Profile } from "#client/account/ProfileRows.tsx";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { SignInAgain } from "#client/account/SignInAgain.tsx";
import { sheetNames } from "#client/account/sheetNames.ts";
import { useCreate } from "#client/create.ts";
import type { SessionAuth } from "#client/module.ts";
import type { SaveState } from "#client/saveState.ts";

interface AddWaySheetProps {
	readonly add: NonNullable<SessionAuth["addSignIn"]>;
	readonly label: string;
	readonly onClose: () => void;
	readonly provider: { readonly id: string; readonly name: string };
}

export function AddWaySheet({ profile, ...props }: AddWaySheetProps & { readonly profile: Profile }) {
	if (profile.hasPassword) {
		return <WithPassword {...props} />;
	}
	if (!profile.recentSignIn) {
		return (
			<Sheet onClose={props.onClose} title={props.label}>
				<SignInAgain profile={profile} sheet={sheetNames.addWay(props.provider.id)} />
			</Sheet>
		);
	}
	return <WithoutPassword {...props} />;
}

function usePages({ id }: AddWaySheetProps["provider"]) {
	const { href, pathname } = useRouter<AnyRouter>().state.location;
	return { "callbackURL": pathname, "errorCallbackURL": pageForRefusal(href), provider: id };
}

function WithPassword(props: AddWaySheetProps) {
	const attempt = useCreate(props.add, {
		fields: PasswordProof,
		fixed: usePages(props.provider),
		initialValues: { password: Redacted.make("") },
		silent: true,
	});
	const password = useField(attempt.form, "password");
	return (
		<Leading {...props} attempt={attempt}>
			<SheetField autoComplete="current-password" field={password} label="Current password" type="password" />
		</Leading>
	);
}

function WithoutPassword(props: AddWaySheetProps) {
	const attempt = useCreate(props.add, { fields: NoFields, fixed: usePages(props.provider), initialValues: {}, silent: true });
	return <Leading {...props} attempt={attempt} />;
}

interface LeadingProps extends AddWaySheetProps {
	readonly attempt: Pick<SaveState<unknown>, "cause" | "save" | "saving">;
	readonly children?: ReactNode;
}

function Leading({ attempt, children, label, onClose, provider: { name } }: LeadingProps) {
	return (
		<Sheet description={`You choose your ${name} account next. It may have another address than yours here.`} onClose={onClose} title={label}>
			<SheetForm attempt={attempt} label={`Go to ${name}`} savingLabel="One moment…">
				{children}
			</SheetForm>
		</Sheet>
	);
}
