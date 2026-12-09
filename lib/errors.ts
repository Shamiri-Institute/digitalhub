/**
 * An expected failure whose message is safe to show the user: server actions show it and do not
 * report it. Kept free of imports so shared client and server modules can throw it.
 */
export class ActionError extends Error {}
