# Dans cette ville… — fabrique de vidéos verticales

Tout est généré en code, sans service payant : voix française locale, musique originale de la série,
décors et personnages en blocs dessinés en faux 3D, sous-titres mot à mot, mixage à −14 LUFS.

- `sortie/` : vidéos finales (MP4 1080×1920, 30 i/s).
- `episodes/<nn-nom>/` : `phrases.json` (texte + phonèmes), `plans.py` (plan par plan), `FICHE.md` (script, légende, hashtags).
- `tools/` : `tts.py` (voix), `audio.py` (musique + bruitages + mixage), `lib.py` (dessin), `render.py` (montage).
- `assets/boucle_serie.wav` : boucle musicale de la série (75 bpm, D–A–Bm–G), la même pour tous les épisodes.
- `IDEES.md` : prochains épisodes.

## Refaire un épisode
```bash
# voix de la série : Piper fr_FR « upmc-medium », locuteur Pierre (vits-piper-fr_FR-upmc-medium,
# release « tts-models » de k2-fsa/sherpa-onnx). Lecture par paragraphes pour une diction continue.
python3 tools/tts.py /chemin/fr_FR-upmc-medium.onnx episodes/01-le-rose --sid 1 --traitement
python3 tools/render.py episodes/01-le-rose --preview   # une image par plan
python3 tools/render.py episodes/01-le-rose             # -> sortie/01-le-rose.mp4
```
Besoins : python3, numpy, pillow, onnxruntime, ffmpeg.
Voix : comme il n'y a pas de phonétiseur installé, les phonèmes (IPA) sont écrits à la main dans `phrases.json`.
Avec une clé ElevenLabs (voix « Liam », eleven_v3), on peut remplacer `voix.wav` + `timings.json` et relancer `render.py`.
