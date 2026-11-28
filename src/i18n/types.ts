import type { hi } from "./hi";

/** Hindi is the reference locale: every other locale must provide the same keys. */
export type MessageKey = keyof typeof hi;
export type Messages = Record<MessageKey, string>;
