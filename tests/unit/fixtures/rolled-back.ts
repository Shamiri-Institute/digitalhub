import { TransactionRollbackError } from "drizzle-orm";

import { db, type Transaction } from "#/db/client";

/** Runs work in a transaction that is rolled back, so the seed is never changed. */
export async function rolledBack<T>(work: (tx: Transaction) => Promise<T>) {
  let result: T | undefined;
  try {
    await db.transaction(async (tx) => {
      result = await work(tx);
      tx.rollback();
    });
  } catch (error) {
    if (!(error instanceof TransactionRollbackError)) throw error;
  }
  return result as T;
}
