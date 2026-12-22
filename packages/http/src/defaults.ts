// An outside API that answers in seconds has hung when an exchange is still open after thirty, and would hold its caller forever.
export const DEFAULT_EXCHANGE_BUDGET = "30 seconds";
