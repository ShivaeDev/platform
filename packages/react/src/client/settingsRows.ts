import { type ComponentProps, createElement, type ReactNode } from "react";
import { ChoiceRow, type ChoiceRowProps } from "#client/account/ChoiceRow.tsx";
import { Note, Row, RowGroup, Rows } from "#client/account/Rows.tsx";
import { SwitchRow, type SwitchRowProps } from "#client/account/SwitchRow.tsx";

// The rows of AccountSection, for settings that another Platform package draws beside it.
export function SettingsSection(props: ComponentProps<typeof Rows>): ReactNode {
	return createElement(Rows, props);
}

export function SettingsGroup(props: ComponentProps<typeof RowGroup>): ReactNode {
	return createElement(RowGroup, props);
}

export function SettingsNote(props: ComponentProps<typeof Note>): ReactNode {
	return createElement(Note, props);
}

export function SettingsRow(props: ComponentProps<typeof Row>): ReactNode {
	return createElement(Row, props);
}

export function SettingsSwitch(props: SwitchRowProps): ReactNode {
	return createElement(SwitchRow, props);
}

export function SettingsChoice<TValue extends string>(props: ChoiceRowProps<TValue>): ReactNode {
	return createElement(ChoiceRow<TValue>, props);
}
