# Career Tree

Clickable map from Class 1 to a job in India. Pick a step to see subjects, duration, where it leads, how to get there, related hobbies and reference links. Tracks your progress in your browser only (localStorage). Works on phone and desktop. Languages: English, Hindi, Marathi, and others as contributors add them.

## Run
    npm install
    npm run dev       # local
    npm test          # data checks + unit + UI tests
    npm run build     # output in dist/

## Deploy (GitHub Pages)
Push to `main`. In the repo, Settings > Pages > Source: GitHub Actions. Then set `REPO_URL` in `src/App.tsx` to your repo.

## Contribute
All content is one JSON file per step in `data/nodes/`. See [CONTRIBUTING.md](CONTRIBUTING.md).