# Known issues

## Needs a person
- **Played by hand.** Both routes were completed by script, which knows where to go and skips some of the walking between points; every spot it uses is one Isko can walk to. Nobody has yet played it through cold, so pacing and how clear the hints are is unproven.
- **Mouse capture.** The test browser refused pointer lock, so only drag-to-look has been exercised.
- **How it sounds.** Levels were measured (nothing clips, nothing is silent); nobody has listened to the effects or the music.
- **The Filipino text** needs a native speaker's read-through.
- **The English text** has been checked for completeness by tests and sampled on screen, not read through in play. The scripted playthrough runs in Filipino.
- **In the claude.ai artifact:** saving, sound and mouse look have not been tried there.
- **On a real phone.** Touch was tested with simulated fingers in a phone-sized window: walking, running, looking, every button, and most screens. Speed, heat, comfort, sound and iPhone Safari are untried, and the story has not been completed by touch.
- **Smoothness.** A frame took 1.1 to 1.5 ms (Medium, 1024x768, version 1.1) on an RTX 4060 laptop. No weaker machine was tried, and the live frame rate was not measured.
- **Fullscreen**, including Ctrl to crouch, and browsers other than Chromium.

- **Third person** was checked in still views, at doors and at every seat. The story was completed by script in first person only.

## Known gaps
- Indoors the third-person camera sits close, and in tight corners it moves right up to Isko and hides him.
- Skirts are stiff and do not fold when someone sits.
- A few spots in the forest (about 0.2% of the ground) can be dropped into but not climbed out of. "Natigil ako" in the pause menu walks Isko back.
- Voices are text only, including Nanay's on the tapes.
- Animation is posed in code, not keyframed in Blender. There are no separate clips for reading or opening doors beyond the reaching arm.
- Isko's outfit does not change along the way, though CHARACTER_BIBLE describes climbing clothes.
- The flashlight has no battery limit, on purpose.
