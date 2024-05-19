type Matcher = (url: string, init?: RequestInit) => boolean;

interface Rule {
  match: Matcher;
  status?: number;
  body: unknown;
}

export function makeFetch(rules: Rule[]): typeof fetch {
  const fn = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    for (const r of rules) {
      if (r.match(url, init)) {
        return {
          ok: (r.status ?? 200) < 400,
          status: r.status ?? 200,
          json: async () => r.body,
          text: async () => JSON.stringify(r.body),
        } as Response;
      }
    }
    throw new Error(`unmatched fetch: ${url}`);
  };
  return fn as unknown as typeof fetch;
}

export function rpcRule(method: string, result: unknown): Rule {
  return {
    match: (url, init) => {
      if (!init?.body) return false;
      try {
        const body = JSON.parse(init.body as string);
        return body.method === method;
      } catch {
        return false;
      }
    },
    body: { jsonrpc: "2.0", id: "rugx", result },
  };
}

export function birdeyeRule(pathMatch: RegExp, data: unknown): Rule {
  return {
    match: (url) => pathMatch.test(url),
    body: { success: true, data },
  };
}
