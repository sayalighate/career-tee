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
Use the Suggest an update button on any step. It opens a pre-filled GitHub issue in a fixed format (see .github/ISSUE_TEMPLATE).

All content is one JSON file per step in `data/nodes/`. See [CONTRIBUTING.md](CONTRIBUTING.md).
## Data sources
Occupation list (3,100+ roles, grouped into 365 job families): National Classification of Occupations 2015, Directorate General of Employment, Ministry of Labour & Employment, Govt of India (https://www.ncs.gov.in). Regenerate with scripts/parse_nco.py then scripts/build_nco.py. Which fields lead to which job families is in data/nco-map.json.

Hindi and Marathi names for NCO roles and job families are in data/nco-i18n/*.json (keyed by NCO code, or F + family code). They were machine-assisted; corrections are welcome through the Suggest button.
