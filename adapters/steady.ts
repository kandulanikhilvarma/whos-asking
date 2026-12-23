/**
 * A fetch that gives up when the line goes quiet. Slow is fine: every piece that arrives resets the clock.
 * Without this, a download that stalls never fails, and whoever is waiting for it waits forever.
 */
export function steady(get: typeof fetch, quiet = 20_000): typeof fetch {
  return async (input, init) => {
    const stop = new AbortController();
    const give = () => stop.abort(new Error("The download went quiet."));
    let clock = setTimeout(give, quiet);
    const signal = init?.signal ? AbortSignal.any([init.signal, stop.signal]) : stop.signal;
    try {
      const reply = await get(input, { ...init, signal });
      clearTimeout(clock);
      if (!reply.body) return reply;
      const reader = reply.body.getReader();
      const body = new ReadableStream<Uint8Array>({
        async pull(out) {
          clock = setTimeout(give, quiet);
          try {
            const { done, value } = await reader.read();
            if (done) out.close();
            else out.enqueue(value);
          } finally {
            clearTimeout(clock);
          }
        },
        cancel: (why) => reader.cancel(why),
      });
      return new Response(body, { status: reply.status, statusText: reply.statusText, headers: reply.headers });
    } finally {
      clearTimeout(clock);
    }
  };
}
