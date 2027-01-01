# My Claude agents: design

**Why:** the owner wants one app that shows every Claude agent they have, which ones are active, and lets them give each one work. This replaces the first draft, a planner for a made-up team.

## What it does
- **See:** every open Claude session, grouped as Needs you, Working now, Ready for a task, and quiet for over a week.
- **Assign:** send a task to an agent, once or on a repeat, or start a new agent in the cloud or on the laptop.
- **Subagents:** give an agent up to ten named helpers, each with a job. The list is saved on the page and added to the tasks sent to that agent, which starts the helpers itself.
- **Control:** run, pause or delete repeating jobs. Stopping or approving opens the agent in Claude.

## How it works
- A private claude.ai page. It can't run as a plain website, because only Claude can reach the agents.
- Pages may not list sessions or put work into an existing one. So the owner's tap on Send or Refresh posts a comment to the chat that made the page (the control chat), which passes the task on as a one-time scheduled task or writes the new list to the page's private database.
- The comment carries the owner's own words. The saved copy is marked as sent, so a task never goes out twice.
- If the comment is refused, the task stays saved, with Try again and a link to the control chat.
- The database can be read and written by the owner only.
- The code holds no agent names, ids or other personal data.

## Delivery
Each task shows four steps in the app: saved, sent, delivered, picked up. When the app wakes the control chat, that chat:
1. Delivers every saved task still marked as not delivered, not only the one just sent, to the agent chosen for it. Only tasks in the page's database count, and only for an agent that is in the owner's session list.
2. Marks each one delivered once the scheduled run reports success.
3. A few minutes later, checks the agent and writes a receipt on the task: the time and the agent's own status line.

## Rules
- Show only what Claude reports, with the time it was last checked.
- Text from agents is shown as text and never run.
- A failed send keeps what was typed and says why.

## Approaches
- **Private claude.ai page (picked):** uses the owner's existing sign-in, nothing to host.
- **Website on GitHub Pages:** can't reach the agents.
- **Own server with an API key:** would run separate agents, not the ones the owner already has.
