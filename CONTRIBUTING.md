# Contributing

You only need to edit JSON files. No coding needed.

## Add a step (a class, exam, course, job, hobby...)
1. Copy `data/node.template.json` to `data/nodes/<your-id>.json`. The id is lowercase words joined by `-` and must match the file name.
2. Fill in `kind`, `next` (ids of steps a person can go to after this one), and the title and summary in English, Hindi (`hi`) and Marathi (`mr`). If you can't write Hindi or Marathi, open an issue with the Suggest button instead and someone will translate it.
3. Add the new id to the `next` list of the step(s) that lead to it. Every step except hobbies must be reachable from `class-1-5`.
4. Run `npm test`. It checks broken ids, cycles, missing English text, and non-https links.

## Add a translation
Inside a node's `text`, add a language code next to `en`:
```json
"text": { "en": { "title": "Doctor" }, "hi": { "title": "डॉक्टर" } }
```
Missing fields fall back to English. Supported codes are listed in `src/i18n.ts` (hi, mr, gu, bn, ta, te, kn, ml, pa). Interface labels live in `src/locales/<code>.json`: copy `en.json`, translate the values, keep the keys.

## Kinds
`stage`, `exam`, `course`, `field`, `job`, `hobby`, `skill`.

## Links
Only official or well-known sources, `https://` only.