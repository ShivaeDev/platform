import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Redacted } from "effect";
import type { ReactNode } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { NoFields, PasswordProof } from "#client/account/fields.ts";
import { Sheet } from "#client/account/Sheet.tsx";
import { SheetField } from "#client/account/SheetField.tsx";
import { SheetForm } from "#client/account/SheetForm.tsx";
import { useCreate } from "#client/create.ts";
import type { SessionAuth } from "#client/module.ts";
import type { SaveState } from "#client/saveState.ts";
import { pageForRefusal } from "#client/signIn/pageForRefusal.ts";

interface AddWaySheetProps {
	readonly add: NonNullable<SessionAuth["addSignIn"]>;
	readonly label: string;
	readonly onClose: () => void;
	readonly provider: { readonly id: string; readonly name: string };
}

export function AddWaySheet({ hasPassword, ...props }: AddWaySheetProps & { readonly hasPassword: boolean }) {
	if (hasPassword) {
		return <WithPassword {...props} />;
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
	readonly attempt: Pick<SaveState<unknown>, "cause" | "revert" | "save" | "saving">;
	readonly children?: ReactNode;
}

function Leading({ attempt, children, label, onClose, provider: { name } }: LeadingProps) {
	function handleClose() {
		attempt.revert();
		onClose();
	}
	return (
		<Sheet description={`You choose your ${name} account next. It may have another address than yours here.`} onClose={handleClose} title={label}>
			<SheetForm attempt={attempt} label={`Go to ${name}`} savingLabel="One moment…">
				{children}
			</SheetForm>
		</Sheet>
	);
}
