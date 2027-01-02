# AIdeaGuy.dev

Short, practical ways to use AI to get things done. A free, static, mobile-first site: answer three questions, get tips and a prompt to paste into any AI, and make a to-do card. Nothing leaves your device unless you add a sign-up form.

- Plain HTML, CSS and JavaScript. No build step, no dependencies.
- `links.json` holds the optional TikTok, LinkedIn and sign-up form URLs, plus `checkoutUrl` (two seats), `checkoutUrlOne` (one seat) `classStart` and `notifyEndpoint` (the "tell me when checkout opens" box, shown only while checkout is off) for the gift class page (https only; empty means off).
- `interviewUrl` in `links.json` sends "Find my starting point" to a fuller interview elsewhere (https only). Empty keeps the five questions on this page.
- `?ref=evie-a` on a link greets the visitor from that video, and the tag goes along only with an email they choose to leave.
- `gift.html` is the class offer; `certificate.html` is the printable gift certificate. Neither is linked from the home page yet.
- `vercel.json` sets the security headers.
- `wordmark.html` previews the animated logo.

Run locally: `npx serve .`

License: Apache-2.0.

## Viral Video Machine (`/vvm`)

Tap the parts of videos you'd stop for (opening, story, look, sound, ending), say what it's about and who it's for, get a script and shot list. The page is one file, `vvm.html`, built from `machine-src/`.

- Unlisted: the page asks search engines not to index it, and nothing on the site links to it. It isn't secret.
- Build: `node machine-src/build.mjs`. Test: `node --test machine-src/test.cjs`.
- No server and no key of ours. Visitors connect their own OpenRouter account (PKCE), and only `:free` models are asked. Or they copy the prompt into any AI and paste the answer back.
- The parts live in `core.js` (`MIXES`, `OPENS`, `STYLES`, `SOURCES`, `SOUNDS`, `ENDINGS`). `parts.js` draws the scenes and makes the sounds in the browser, so no footage or music is borrowed.
- Importing a video or link is a second way in. Pasted TikTok, YouTube and Instagram links are never downloaded. YouTube and TikTok show in their own player (`frame-src` in `vercel.json`), and the link goes into the copied prompt. Only a saved file gets the cut-by-cut study.
- `vvm-how.mp4` and `vvm-how.jpg` are the silent, captioned explainer behind "Watch how it works". The clip in it is drawn, so nobody's footage is used.
- The video is read in the browser. Twelve stills and the visitor's answers go to the AI they connected.
- Plans and results live in the visitor's browser (`store.js`), with backup and load. The file is `{app, v, docs}`, with paths such as `videos/{id}`, `tests/{id}` and `tries/{id}`.
