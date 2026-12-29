# Armaan Khan: Matchday

A playable 3D portfolio built as a night at the football (Vite, Three.js, motion).
Live at https://footbolio.vercel.app

```
npm install
npm run dev      # local preview
npm run build    # production files in dist/
```

## What is in the match

- Eight chapters you dribble through: school, university, a squad of projects, trophies,
  certifications, skills and a final whistle.
- Penalties, free kicks past a wall and a five-shot shootout. Drag from the ball to aim;
  free kicks can curve left or right.
- Themes, emotes, a Mexican wave and photo mode one tap away, plus a "Fan zone" tray of small missions.
- A stadium that reacts: camera flashes, flame jets for a goal, a trail off the ball as he dribbles.
- A match programme on the scoreboard (or press M, or 1 to 8) to jump to any chapter.
- Project filters, skill-to-project links, a transfer offer, a player card and a printable summary.
- "Just the facts" turns it all into a plain page.

## Editing

Projects, grades, trophies, certificates and skills live in `src/data.js`. Some headline
numbers are also written in `index.html`, `src/scene/stations.js` (3D boards),
`src/scene/atmosphere.js` (big screens) and `src/card.js`.
