# Armaan Khan: Matchday

A playable 3D portfolio built as a night at the football, with Vite, Three.js and motion.

**Live at https://footbolio.vercel.app**

## Run it

```
npm install
npm run dev       # local development server
npm run build     # production files in dist/
npm run preview   # serve the production build
```

## What is in the match

**The journey**

- A match ticket to get in, then a floodlit walk-out for the number 10.
- Eight chapters you dribble through: kick off, school, university, a squad of projects,
  trophies, certifications, skills and a final whistle.
- "Watch highlights" runs through the chapters for you.
- A match programme on the scoreboard to jump to any chapter.

**The portfolio**

- Scouting reports for every project, with filters and skill-to-project links.
- Hackathon reports and certificates that open in place.
- A transfer offer to sign, a gold player card to save as an image and a one-page summary to print.

**Things to play with**

- Keepie-uppies, penalties, free kicks past a wall and a five-shot shootout.
- Night, dusk and rain themes, emotes, a Mexican wave and photo mode.
- A "Fan zone" tray of eleven small missions. Finish them all for a Club Legend player card.
- A stadium that reacts, with synthesised crowd sound and a spoken commentator.

## Controls

| Input | What it does |
| --- | --- |
| Scroll | Dribble through the match |
| `←` `→` | Previous or next chapter |
| `M` | Open the match programme |
| `1` to `8` | Jump to a chapter |
| `W` | Start a Mexican wave |
| Drag | Look around. At the goal, drag from the ball to aim |
| Tap | Open shirts, trophies and certificates |

## Without the show

- "Just the facts" turns the whole thing into a plain page, and it is what you get if 3D fails to load.
- Sound can be turned off from the top bar, or with "Enter without sound" on the ticket.
- With reduced motion set on your device, the walk-out and most interface animations are skipped.

## Project layout

```
index.html       page content and dialogs
src/main.js      chapters, project reports, plain-page view
src/game.js      the match: player, ball, camera and controls
src/data.js      portfolio content
src/card.js      player card
src/audio.js     crowd, cheer and kick sounds
src/scene/       3D stadium, player and effects
src/extras/      walk-out, programme, missions, commentator and other add-ons
public/          certificate images and the social preview
```

## Editing

Projects, grades, trophies, certificates and skills live in `src/data.js`. Some headline
numbers and lines are also written by hand, so check these too:

- `index.html` (page text, transfer offer and player card description)
- `src/card.js` (player card)
- `src/game.js` (commentary lines)
- `src/scene/stations.js` (3D boards)
- `src/scene/atmosphere.js` (big screens and banners)
- `src/extras/broadcast.js` (match programme teasers)
- `src/extras/programme.js` (printed summary)
