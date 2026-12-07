import { Schema } from "effect";

// A batch size of zero would make every batch look full and repeat forever, so a bad size fails where the schedule is defined.
export const ReceiptBatchSize = Schema.Number.check(Schema.isInt(), Schema.isGreaterThan(0));
