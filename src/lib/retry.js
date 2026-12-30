const READS = /^(find|count|aggregate|groupBy)/;
const DROPPED = new Set(["P1001", "P1017"]);

/**
 * Runs a database call again, once, if the connection had dropped. Only for reads:
 * a write may have gone through before the connection was lost.
 */
export async function retryRead({ operation, args, query }) {
  try {
    return await query(args);
  } catch (error) {
    if (!READS.test(operation) || !DROPPED.has(error?.code)) throw error;
    return query(args);
  }
}
