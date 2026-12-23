export interface ClientDatabase {
	beginTransaction?: () => Promise<{ db: ClientDatabase; commit: () => Promise<void>; rollback: () => Promise<void> }>;
	executeSql: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
	poolCounts?: () => { max: number; total: number; idle: number; waiting: number } | null;
	setSessionStatements?: (statements: string[]) => Promise<void>;
}
