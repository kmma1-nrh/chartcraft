# My Claude agents: design

**Why:** the owner wants one app that shows every Claude agent they have, which ones are active, and lets them give each one work. This replaces the first draft, a planner for a made-up team.

## What it does
- **See:** every open Claude session, grouped as Needs you, Working now, Ready for a task, and quiet for over a week.
- **Assign:** send a task to an agent, once or on a repeat, or start a new agent in the cloud or on the laptop.
- **Subagents:** give an agent up to six named helpers, each with a job. The list is saved on the page and added to the tasks sent to that agent, which starts the helpers itself.
- **Control:** run, pause or delete repeating jobs. Stopping or approving opens the agent in Claude.

## How it works
- A private claude.ai page. It can't run as a plain website, because only Claude can reach the agents.
- Pages may not list sessions or message them. So the chat that made the page writes the list to its private database when the owner taps Refresh (other sessions need approval for every save), and tasks travel as one-time scheduled tasks aimed at a session.
- The database can be read and written by the owner only.
- The code holds no agent names, ids or other personal data.

## Rules
- Show only what Claude reports, with the time it was last checked.
- Text from agents is shown as text and never run.
- A failed send keeps what was typed and says why.

## Approaches
- **Private claude.ai page (picked):** uses the owner's existing sign-in, nothing to host.
- **Website on GitHub Pages:** can't reach the agents.
- **Own server with an API key:** would run separate agents, not the ones the owner already has.
