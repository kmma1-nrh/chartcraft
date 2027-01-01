# Crew: design

**Why:** one private place to run a small team of AI helpers, inspired by a demo video. Built one part at a time, then joined into one app. For one person, on phone and computer.

## Parts, in order
1. **Organization** (this plan): team map, new agent in three steps, new company, agent page with its job, rules and permissions.
2. **Brain:** notes written once that every agent reads before starting.
3. **Work:** agents do real tasks with AI (web research, drafts), within a spending limit. Needs a server and a paid AI key.
4. **Home and morning brief:** ask one assistant, it hands out the work; a daily summary built only from real activity.

Later: Gmail, Calendar, live browser view, voice, health page.

## Rules
- Nothing is sent, bought or posted without the owner's approval. This cannot be switched off.
- Never show invented activity or numbers. Until part 3, the app says plainly that agents cannot work yet.
- Characters are original illustrations, not copies of the ones in the video.
- Dark screen with a warm glow.
- ChartCraft's files are not touched.

## Approaches
- **Inside ChartCraft:** rejected. Different product, and ChartCraft's offline worker answers every page under its address with ChartCraft itself.
- **Separate app, plain web files (picked):** no build step, same style of code as ChartCraft, opens on any phone. A server is added in part 3 only for AI work.
- **Separate app on a framework with a server from day one:** more to host and pay for before anything needs it.

## Builder's calls
- Working name "Crew", in `crew/` until it has its own repository.
- Data stays in the browser, with a copy/restore backup so it can move.
- Opens with a clearly marked example team that one tap clears.
- Map and list views, because a wide map is hard to use on a phone.
