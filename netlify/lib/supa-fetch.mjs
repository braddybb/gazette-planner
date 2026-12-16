// Supabase key shim (Dec 2026). Supabase's new keys (sb_publishable_..., sb_secret_...) aren't JWTs:
// they must be sent in the "apikey" header only, never as "Authorization: Bearer". This drops the
// Authorization header from requests to Supabase whenever it carries an sb_ key. Old keys are untouched,
// so this works before and after the switch. Imported once at the top of each function that talks to Supabase.
if (!globalThis.__gazetteSupaShim) {
  globalThis.__gazetteSupaShim = true;
  const original = globalThis.fetch;
  const isSb = v => typeof v === "string" && /^Bearer\s+sb_/i.test(v);
  globalThis.fetch = (input, init) => {
    try {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : (input && input.url) || "";
      if (/\.supabase\.co\//.test(url)) {
        if (init && init.headers) {
          const h = init.headers;
          if (h instanceof Headers) { if (isSb(h.get("authorization"))) { const c = new Headers(h); c.delete("authorization"); init = { ...init, headers: c }; } }
          else if (Array.isArray(h)) { if (h.some(([k, v]) => k.toLowerCase() === "authorization" && isSb(v))) init = { ...init, headers: h.filter(([k]) => k.toLowerCase() !== "authorization") }; }
          else { const k = Object.keys(h).find(k => k.toLowerCase() === "authorization"); if (k && isSb(h[k])) { const c = { ...h }; delete c[k]; init = { ...init, headers: c }; } }
        } else if (typeof Request !== "undefined" && input instanceof Request && isSb(input.headers.get("authorization"))) {
          const c = new Headers(input.headers); c.delete("authorization"); input = new Request(input, { headers: c });
        }
      }
    } catch (e) { /* never block a request because of the shim */ }
    return original(input, init);
  };
}
