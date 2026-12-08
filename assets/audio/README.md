# Background music

`flags-together.mp3` is an original 74-second, looping, anthem-inspired festival
instrumental with synthesized flute, strings, horn, harp, bells and soft drums.
It contains no sampled recordings or quoted national anthem melodies.
Composition and synthesis are reproducible with `scripts/compose-festival-score.py`;
the master is encoded at 192 kbps stereo, 44.1 kHz, with -17 LUFS loudness.
The compressed track downloads during loading and plays continuously across
activities through one native audio element. The music button controls it.
Voice-over remains disabled for this release.

# Opening voice and lip sync

`puzzle-opening.mp3` is the existing recorded invitation.
`puzzle-invitation.wav` preserves its pitch and speed, inserting .582 seconds
of silence at source time .238 for the dramatic pause after “Kya”.
`puzzle-invitation.json` was generated from the final WAV with
[Rhubarb Lip Sync 1.14.0](https://github.com/DanielSWolf/rhubarb-lip-sync)
using `rhubarb -r phonetic -f json`. The analyzer is a build-time tool only.

The recording and analyzed cues load together. One Web Audio source owns the
whole line; output-clock time selects the visible painted mouth attachment.
The response button is only created after the voice finishes and a short hold.
