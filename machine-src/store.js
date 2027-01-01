/* A visitor's plans and results, kept in their own browser. Nothing here is sent anywhere.
   Same calls and the same shapes (videos, tests, tries, hooks, state) as the original tool's database. */
window.VVMStore = (() => {
  const PRE = "vvm:", subs = new Set();
  const copy = x => JSON.parse(JSON.stringify(x));
  try { localStorage.setItem(PRE + "ping", "1"); localStorage.removeItem(PRE + "ping"); } catch (e) { return null; }
  const read = p => { try { const s = localStorage.getItem(PRE + p); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  const keys = () => Object.keys(localStorage).filter(k => k.startsWith(PRE)).map(k => k.slice(PRE.length)).filter(k => k.split("/").length === 2);
  const snap = p => { const d = read(p); return { id: p.split("/")[1], exists: !!d, data: () => d }; };
  const list = c => ({ docs: keys().filter(k => k.startsWith(c + "/")).map(snap) });
  const tell = p => { for (const s of [...subs]) if (!p || s.p === p || p.startsWith(s.p + "/")) s.run(); };
  const sub = (p, make, cb) => { const s = { p, run: () => cb(make()) }; subs.add(s); queueMicrotask(s.run); return () => subs.delete(s); };
  addEventListener("storage", e => { if (e.key === null) tell(); else if (e.key.startsWith(PRE)) tell(e.key.slice(PRE.length)); });
  const SAFE = /^(videos|tests|tries|hooks|state)\/[\w-]{1,80}$/;
  return {
    doc: p => ({
      get: async () => snap(p),
      set: async d => { localStorage.setItem(PRE + p, JSON.stringify(d)); tell(p); },
      delete: async () => { localStorage.removeItem(PRE + p); tell(p); },
      onSnapshot: cb => sub(p, () => snap(p), cb)
    }),
    collection: c => ({ onSnapshot: cb => sub(c, () => list(c), cb) }),
    /* One plain file a person or a script can read: {app, v, docs: {"videos/p-1": {...}}} */
    dump: () => ({ app: "viral-video-machine", v: 1, at: new Date().toISOString(), docs: Object.fromEntries(keys().filter(k => SAFE.test(k)).map(k => [k, read(k)])) }),
    restore: f => {
      if (f?.app !== "viral-video-machine" || !f.docs) throw new Error("That file isn't a backup from this page.");
      let n = 0;
      for (const [k, d] of Object.entries(f.docs)) if (SAFE.test(k) && d && typeof d === "object" && !Array.isArray(d)) { localStorage.setItem(PRE + k, JSON.stringify(copy(d))); n++; }
      tell(); return n;
    }
  };
})();
