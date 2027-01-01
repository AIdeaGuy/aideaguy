/* How a test round picks its next move. Plain functions, no page code, so the same rules can be checked on their own.
   A "test" is one video. A "try" is one version of it. Each try changes one thing: the opening, the format or the edit. */
const RULE0 = {
  min: 200,      // fewer views than this can't be judged
  good: 65,      // skip rate under this means the opening holds
  bad: 75,       // skip rate at or over this means the opening is the problem
  gain: 3,       // points a new version must improve by to count as better
  wait: 24,      // hours before reading a trial
  perVideo: 1,   // versions of one video posted in 24 hours
  perDay: 3      // trials of all videos posted in 24 hours
};
const HOUR = 3600e3;
const ms = t => t ? new Date(t).getTime() : 0;
const has = v => v !== null && v !== undefined && v !== "";
const isRead = t => has(t.views) && has(t.skip);
const byPosted = (x, y) => ms(x.postedAt) - ms(y.postedAt) || (x.label < y.label ? -1 : 1);
/* Rough 95% margin, in points, on a share measured over n views. */
const margin = (pct, n) => n ? 196 * Math.sqrt((pct / 100) * (1 - pct / 100) / n) : 100;
/* Is the gap between two skip rates bigger than chance alone would often give? */
const clear = (x, y) => Math.abs(x.skip - y.skip) > Math.hypot(margin(x.skip, x.views), margin(y.skip, y.views));
function verdict(t, R) {
  if (!isRead(t)) return "";
  if (t.views < R.min) return "few";
  return t.skip < R.good ? "holds" : t.skip < R.bad ? "close" : "leaves";
}
/* Did this version beat the one it was built from? Fewer skips first, then more of the video watched. */
function better(child, parent, R) {
  if (verdict(child, R) === "few") return false;
  if (parent.skip - child.skip >= R.gain) return true;
  if (child.skip - parent.skip >= R.gain) return false;
  return has(child.kept) && has(parent.kept) && child.kept - parent.kept >= R.gain;
}
/* Returns {k, t, why facts}. k is the move: draft, read, skip, post, wait, more, openings, format, graph, edit, ready, park, pick, done. */
function move(test, tries, rules, now, postedToday) {
  const R = { ...RULE0, ...(rules || {}) };
  if (test.stage === "draft") return { k: "draft" };
  if (test.stage !== "testing") return { k: "done" };
  const T = tries.filter(t => !t.off).sort(byPosted), open = T.filter(t => t.changed === "opening");
  if (test.channel === "line") return lineMove(open, R, now);
  const posted = T.filter(t => t.postedAt), age = t => (now - ms(t.postedAt)) / HOUR;
  const due = posted.find(t => !isRead(t) && age(t) >= R.wait);
  if (due) return { k: has(due.views) ? "skip" : "read", t: due };
  const fresh = posted.filter(t => !isRead(t)), last24 = posted.filter(t => age(t) < 24);
  const next = open.filter(t => !t.postedAt).sort((x, y) => x.label < y.label ? -1 : 1)[0];
  const later = T.filter(t => t.changed !== "opening" && !t.postedAt)[0];
  const room = t => {
    if (last24.length >= R.perVideo) return { k: "wait", until: ms(last24[0].postedAt) + 24 * HOUR, t, why: "day" };
    if ((postedToday || 0) >= R.perDay) return { k: "wait", t, why: "cap" };
    return { k: "post", t };
  };
  if (next) return room(next);
  if (fresh.length) return { k: "wait", until: ms(fresh[0].postedAt) + R.wait * HOUR, t: fresh[0], why: "numbers" };
  const judged = T.filter(t => isRead(t) && t.views >= R.min), rank = open.filter(t => judged.includes(t)).sort((x, y) => x.skip - y.skip || (y.kept || 0) - (x.kept || 0));
  if (rank.length < 2) return posted.length >= 10 ? { k: "park", why: "few" } : { k: "more" };
  const top = rank[0], tie = !clear(rank[0], rank[1]);
  if (top.skip >= R.good) return open.length >= 10 ? { k: "park", why: "openings", t: top } : { k: "openings", t: top, near: top.skip < R.bad };
  if (!T.some(t => t.changed === "format")) return { k: "format", t: top, tie, second: rank[1] };
  if (later) return room(later);
  let lead = top, flat = false, edits = 0;
  for (const t of T.filter(t => t.changed !== "opening" && isRead(t))) {
    const won = better(t, lead, R);
    if (won) lead = t;
    if (t.changed === "edit") { edits++; flat = !won; }
  }
  if (flat || edits >= 4) return { k: "ready", t: lead, edits };
  return has(lead.dropAt) ? { k: "edit", t: lead } : { k: "graph", t: lead };
}
/* The stand-in while Instagram isn't ready: each opening line goes up as its own TikTok photo post. */
function lineMove(open, R, now) {
  const age = t => (now - ms(t.linePostedAt)) / HOUR, up = open.filter(t => t.linePostedAt).sort((x, y) => ms(x.linePostedAt) - ms(y.linePostedAt));
  const due = up.find(t => !has(t.lineViews) && age(t) >= R.wait);
  if (due) return { k: "read", t: due, line: 1 };
  const last = up[up.length - 1], next = open.find(t => !t.linePostedAt);
  if (last && age(last) < 24 && (next || !has(last.lineViews))) return { k: "wait", until: ms(last.linePostedAt) + 24 * HOUR, t: next || last, why: next ? "day" : "numbers", line: 1 };
  if (next) return { k: "post", t: next, line: 1 };
  const rank = [...open].sort((x, y) => y.lineViews - x.lineViews);
  return { k: "pick", t: rank[0], second: rank[1], line: 1 };
}
if (typeof module !== "undefined") module.exports = { move, margin, clear, verdict, better, RULE0 };
