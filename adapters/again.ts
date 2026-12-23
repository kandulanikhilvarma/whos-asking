/** Runs work again when it fails, waiting a little longer each time. A weak connection often drops a big file once. */
export async function again<T>(work: () => Promise<T>, waits: readonly number[] = [1000, 3000]): Promise<T> {
  for (const wait of waits) {
    try {
      return await work();
    } catch {
      await new Promise((done) => setTimeout(done, wait));
    }
  }
  return work();
}
