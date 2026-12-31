# The World of ANAMNESIS

David J Woodbury’s interactive horror project at [davidjwoodbury.com](https://davidjwoodbury.com/). GitHub Pages serves the repository root on `main`. Keep `CNAME` and `.nojekyll` in place. There is no build step.

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` in the repository root and visit [the homepage](http://127.0.0.1:8000/). Use a range-capable HTTP server to test seeking in the audio and video files.

## Entrances

- `/#files` opens the five Witness Files. The captioned excerpts and posters live under `assets/anamnesis/files/`.
- `/#faq` leads to the Q&A. A question has a stable link such as `/#q-time`. Keep the FAQPage JSON in `index.html` in sync with the visible answers.
- `/#music` opens the Fragment Archive. `/#fragment-19-t62` cues Fragment 19 at 1:02. The clue link opens a draft in the visitor’s email app.
- `/anamnesis-live/` opens the four-act show. `?scene=19` includes the Handler’s introduction and `?fragment=19` goes straight to the song. Use `whiteout` for the encore.
- `/fragment-whiteout.html` and `/fragment-whiteout-game/` open the animated comic and the game.
- `/witness-collection/` pairs films with the shop listings. Keep item links and prices aligned with the store.

## Contact

Send lore questions and theories to woa@4ourmedia.com. Booking and press go to david@4ourmedia.com.
