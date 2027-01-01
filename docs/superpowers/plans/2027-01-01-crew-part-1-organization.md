# Crew Part 1 (Organization) Implementation Plan

**Goal:** A working team map where the owner adds companies and agents and edits each agent.
**Architecture:** `model.js` holds pure state changes and map layout, `faces.js` draws characters, `app.js` is the interface. Plain scripts, no build.
**Tech Stack:** HTML, CSS, JavaScript, `node --test`.
**Spec:** `docs/superpowers/specs/2027-01-01-crew-design.md`

## Global Constraints
- No file outside `crew/` and `docs/` changes.
- No invented activity. Agents are described as not working yet.
- User text is always escaped before it joins HTML.
- Works at 360px wide, by keyboard, and with reduced motion.

## Review Focus
- Removing an agent others report to: they move up to its boss.
- Making an agent report to someone beneath it: refused.
- Moving an agent to another company: the people under it move too.
- Broken or foreign backup text: refused, current team kept.
- Names containing HTML, or blank names: shown as text, or refused.

## Tasks
### Task 1: Model (`crew/model.js`, `crew/test/model.test.js`)
Produces `M.blank()`, `M.sample()`, `M.addCompany(s, d)`, `M.addAgent(s, d)`, `M.editAgent(s, id, patch)`, `M.removeAgent(s, id)`, `M.removeCompany(s, id)`, `M.bosses(s, id, company)`, `M.layout(s)`, `M.parse(text)`, `M.JOBS`. Changes return a new state and throw `Error` with a plain message when refused.
- [x] Tests first, see them fail, implement, see them pass, commit.

### Task 2: Characters (`crew/faces.js`)
Produces `FACES` (12 entries with `id`, `name`) and `face(id, full)` returning SVG text.
- [x] Test count, unique ids and valid SVG; draw; look at all 12; commit.

### Task 3: Interface (`crew/index.html`, `crew/style.css`, `crew/app.js`)
Map with pan, zoom and fit; list view; three-step new agent; new company; agent page (Profile, Rules, Permissions, Activity); manage with backup; undo on delete.
- [x] Drive every flow in a real browser at phone and computer size, fix, commit, push.
