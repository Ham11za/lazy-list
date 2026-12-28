# Sound credits

All five study sounds are real audio files stored in this folder and played
with the browser's `<audio>` element (no live streaming, no accounts, no ads).
They were trimmed, mixed, loudness-matched and converted to MP3 with ffmpeg.

| Sound | File | Source | Author | License |
| --- | --- | --- | --- | --- |
| 🌧️ Rain + thunder | `rain.mp3` | [Rain against the window.ogg](https://commons.wikimedia.org/wiki/File:Rain_against_the_window.ogg) (Wikimedia Commons, originally PDSounds) mixed with thunder from [Orage.ogv](https://commons.wikimedia.org/wiki/File:Orage.ogv) (Wikimedia Commons) | cori (rain), KoS (thunder) | Public domain |
| 🌊 Ocean | `ocean.mp3` | [Waves.ogg](https://commons.wikimedia.org/wiki/File:Waves.ogg) (Wikimedia Commons) | Dsw4 | Public domain |
| 🔥 Flaming Woods | `fire.mp3` | [Fire.ogg](https://commons.wikimedia.org/wiki/File:Fire.ogg) (a campfire, Wikimedia Commons) layered with [Dry grass burning in open fireplace.ogg](https://commons.wikimedia.org/wiki/File:Dry_grass_burning_in_open_fireplace.ogg) (Wikimedia Commons) | Cary Bass, ezwa | Public domain |
| 🎧 8 Hz | `8hz.mp3` | Generated for Lazy List with ffmpeg: 200 Hz sine in the left ear + 208 Hz sine in the right ear = 8 Hz binaural theta beat. Use headphones. | Lazy List | Public domain / generated |
| 🌙 Night | `night.mp3` | [Gryllus campestris - sound.ogg](https://commons.wikimedia.org/wiki/File:Gryllus_campestris_-_sound.ogg) (Wikimedia Commons) | Baudewijn Odé | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

## Changes made to the recordings

- **Rain** (`rain.mp3`, 70 s): the rain recording was boosted to be clearly
  louder and high-pass filtered, then two rolling thunder rumbles from
  `Orage.ogv` were mixed in (around 0:07 and 0:48).
- **Flaming Woods** (`fire.mp3`, 50 s): the old bonfire recording (which had
  people talking in the background) was removed. The new file layers two
  voice-free fire recordings: a wood campfire crackle and a dry-grass fire
  crackle, cross-faded into a seamless loop.
- **Ocean** (`ocean.mp3`, 60 s), **Night** (`night.mp3`, 30 s): trimmed to
  loops and loudness-normalised. **8 Hz** (`8hz.mp3`, 30 s): generated stereo
  binaural tone.
- All files are 44.1 kHz stereo MP3 at 96 kbps (128 kbps for 8 Hz).

`night.mp3` is a trimmed and re-encoded version of a CC BY-SA 4.0 recording
and is shared under the same license (CC BY-SA 4.0). All other files are
public domain or generated for this project.

## Why not YouTube?

YouTube does not provide downloadable audio, and playing YouTube audio in the
background needs the official YouTube player (with video, ads and an internet
connection), which cannot be hidden without breaking YouTube's terms of
service. Local files from Wikimedia Commons are legal, free, work offline and
load instantly.
