const READS = /^(find|count|aggregate|groupBy)/;
/** What a lost connection looks like: to Prisma, to the database driver, or to the network itself. */
const DROPPED = new Set(["P1001", "P1008", "P1017", "P2039", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EPIPE"]);
const TRIES = 3;
const rest = (ms) => new Promise((done) => setTimeout(done, ms));

/** Runs something that only reads, up to three times, for as long as `again` says that the failure may pass. */
export async function tryReading(read, again = () => true) {
  for (let left = TRIES - 1; ; left--) {
    try {
      return await read();
    } catch (error) {
      if (!left || !again(error)) throw error;
      await rest((TRIES - left) * 150);
    }
  }
}

/**
 * Runs a database call again if the connection had dropped. Only for reads:
 * a write may have gone through before the connection was lost.
 */
export const retryRead = ({ operation, args, query }) => tryReading(() => query(args), (error) => READS.test(operation) && DROPPED.has(error?.code));
