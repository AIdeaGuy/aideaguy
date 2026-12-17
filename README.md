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
