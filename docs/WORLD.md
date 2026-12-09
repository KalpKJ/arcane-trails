# Arcane Trails — The World

The mythology, the power system, the regions, the bestiary, and the endgame.
`STORY.md` covers the opening and the act-by-act structure; this is the thing underneath it.

Built out from the prologue Kalp and Shreyansh designed: the dragon, the glitched
accusation, and the cut to a bedroom. Everything here is downstream of that idea.

---

## 1. The secret (read this first, tell no one)

**The light you spend the whole game collecting is what lets the disaster happen.**

Every power past your basic attack is Whisperroot light, pulled out of the ground and
carried in your body. By the last act you are the brightest thing in the world. You are not
a hero who got strong — you are a **cup that got full**, and someone has been waiting for
you to finish filling.

The dragon in the prologue is not razing the world. It came for **you**. The Heartwood burns
because you were standing next to it.

That is the grave sin. It is un-nameable in the prologue because _you have not committed it
yet_ — the player's own future is what is censored.

> **This sentence is the spine of the game: _the light you gathered was the thing that let it in._**

Everything else in this document exists to serve that reveal. Do not soften it, and do not
let it stay undecided — a mystery the authors haven't solved is a mystery with no answer,
and players can smell it from an hour away.

---

## 2. The Whisperroot

It looks like a root network. It runs under the whole continent, surfacing as **lumen
crystals** wherever it comes close to air. Where it shines, things stay ordinary. Where it
goes dark, things do not.

It is not a plant. It is the **root system of something buried and sleeping**, and the light
is what keeps it asleep. Take the light out of the ground and the thing beneath begins to
stir. Nobody alive knows this. Two people in the game know it. One of them is the villain.

**The Heartwood** is the only place the Whisperroot still breaks the surface as a living
tree. It is a day's walk from nowhere, it is the size of a cathedral, and it is the last
thing standing between the world and a very long night.

It is the tree the dragon tears down in the prologue.

### The Kindlers

Somebody did all of this before.

The Kindlers were the civilisation that worked out how to draw the light up out of the roots
and hold it in a human body. They built lantern-cities. They were, by every account that
survives, magnificent.

They are still here. They never finished dying. The light they swallowed keeps their bodies
walking around their buried city with nothing behind the eyes — **lumen-lit husks**, glowing
from the inside, going through the motions of a civilisation that ended six hundred years
ago.

They are what the player is becoming, and the player meets them two regions before the game
says so out loud. That is on purpose. **The best version of this twist is the one the player
works out before a character explains it.**

### The dragon

The Kindlers kept it. It eats light — which is exactly why it was useful to them, and
exactly why it comes for a full vessel.

The records call it **Ashling**. A thing the size of a village, and its keepers gave it a pet
name. Use that. Find the name carved somewhere in Region 5 long before the player learns
what it belongs to.

---

## 3. The power system

Three layers. Only the middle one is the game's real progression.

### Discipline — what you trained as

Your class. Permanent, chosen once, decides your basic attack and your weapon.
Currently **Arcanist** (staff, mana) and **Hunter** (bow, focus); the architecture takes more.

A Discipline is mundane. An Arcanist pushes force through a staff. A Hunter shoots straight.
Neither is magic and neither grows much. This is the floor, and the player must feel its
limits in the first ten minutes.

### Motes — what you took

Light prised out of the world, one piece per region, each taken off that region's boss.

A mote is always **two things at once**:

- **A tool.** It changes how you fight or move.
- **A key.** It opens a kind of obstacle — and that obstacle gets retrofitted into regions
  the player already walked through, so the old world reopens every time they grow. This is
  Pokémon's badge-and-HM loop and it is the cheapest way to make seven regions feel like
  fifteen.

The mote list **is** the badge case. It is the collection hook, the progress bar, and the
story, in one screen. `spells.ts` already has the shape for this; `LIGHT_ORB` is mote one.

### The Weight — what it costs

Here is the part that makes the game eerie instead of generic.

**Light does not come off.** Every mote you hold makes you brighter, and the game shows it on
your sprite: a faint glow at one mote, unmistakable by four, and by the last act the player
lights the room they walk into whether they want to or not.

The player watches themselves become the thing from the prologue, one region at a time, and
the game never once comments on it.

That alone is worth building — it is pure art and costs no systems. Optionally it also bites:
the lumen-touched can see you from much farther away as your Weight climbs, so every power
you take makes the world more dangerous. **Flagged as optional on purpose:** it is a real
difficulty knob and could easily feel like a punishment for playing well. Prototype it in one
region before committing.

### Levelling

Levels give small stat growth and act as gates. They are not the progression — the motes and
gear are. This answers the open question in `STORY.md`: stop trying to make `+maxHp` feel
good and let levels be a floor check instead.

---

## 4. Regions

Seven, escalating from pastoral to mythic. Each is a place the Whisperroot surfaces, and each
is more wrong than the last. Three exist.

| #   | Region                    | Feel                                                                                                                                                                             | Mote                                                 | Status |
| --- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------ |
| 1   | **Willowbrook**           | Pastoral. Home. Nothing is wrong here yet.                                                                                                                                       | —                                                    | Built  |
| 2   | **Whispering Woods**      | First wrongness. Animals behaving like they're being told to.                                                                                                                    | —                                                    | Built  |
| 3   | **Whisperroot Hollow**    | Underground. You see the roots for the first time, and they are breathing.                                                                                                       | **Light Orb**                                        | Built  |
| 4   | **The Drowned Steps**     | A flooded stone stairway going down further than it should. The roots run _through_ the masonry — which means somebody built here on purpose. First proof you are not the first. | Something that parts or stills water                 | —      |
| 5   | **Cinderfen**             | A burned region where nothing has rotted. Everything is still standing, and all of it is black. A dragon was kept here. Its name is carved on the kennel wall.                   | Something that survives or redirects fire            | —      |
| 6   | **The Lantern Sepulchre** | The Kindlers' buried city, lit from inside by its own dead. They greet you. They have been expecting a recruit. **This is where the player works out the twist.**                | Something taken off a thing that used to be a person | —      |
| 7   | **The Heartwood**         | Daylight, open sky, the largest living thing in the world — and the player already knows exactly how this ends, because they played it in the first five minutes.                | —                                                    | —      |

The template, which is what makes region eight affordable:

> **new area → a new enemy asking a new question → a boss → a mote that is also a key → old
> regions reopen**

### Gating

Region transitions stay shut until the act that opens them is done, and a closed gate always
gives a reason in a character's voice. A gate that explains itself teaches the player that the
world has a shape and that progress is what changes it.

---

## 5. The bestiary

The rule that keeps twenty enemies from becoming twenty variations of one enemy:

**Every enemy asks a different question.** If the player's answer is "hold attack and walk
backwards," it is not a new enemy, it is a reskin.

### Two families, and the player can tell at a glance

**Feral** — ordinary creatures the dark made savage. Mundane, physical, no glow. They drop
nothing but loot. These are a symptom.

**Lumen-touched** — things that drank the light directly. They _glow_, they do unnatural
things, and they are the only things that drop motes. Anything glowing is both more dangerous
and more valuable.

That is the entire visual language, it is readable in one frame of pixel art, and it means a
new creature communicates its own threat level before it moves.

### Starters

| Enemy               | Family        | The question it asks                                                                                                                  |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Slime**           | Feral         | Can you wait? (Telegraphed lunge, punishes impatience.) — built                                                                       |
| **Wolf**            | Feral         | Can you keep moving? (Leap, punishes standing still.) — built                                                                         |
| **Mire Heart**      | Lumen-touched | Can you fight in the dark? — built                                                                                                    |
| **Thresher**        | Feral         | Can you fight something that doesn't flinch? Ignores knockback, so kiting stops working.                                              |
| **Wisp-hound**      | Lumen-touched | Can you fight something faster than you? Only vulnerable right after it lunges.                                                       |
| **Rootling**        | Lumen-touched | Can you prioritise? Harmless alone; it is digging, and if you let it finish it wakes the others.                                      |
| **Husk-bearer**     | Lumen-touched | Can you give up your light? Shielded until you spend a mote on it. Makes the resource a tactical choice, not a key.                   |
| **Choirman**        | Lumen-touched | Will you kill something that talks to you politely? A walking Kindler. It greets you by the name of a recruit six hundred years dead. |
| **Cinder-wyrmling** | Lumen-touched | Can you handle the dragon's shape at a small scale? Teaches Ashling's moveset so the final fight is read, not memorised.              |

That last one is a real design trick worth keeping: **teach the final boss's vocabulary in
the region before it**, so the hardest fight in the game feels legible instead of unfair.

---

## 6. The villain

**This is the one decision that cannot wait.** Act 1 dialogue has to foreshadow it, so it has
to be fixed before another line of dialogue is written.

Their goal, whoever they are: gather the Whisperroot's light into a single body, then break
that body to release it, and wake what the light has been keeping asleep. The player is the
cup. Ashling is the hammer.

**Recommendation — Guildmaster Rowan.**

He sends you on every contract. He hands you the ability that ends Act 1. He is "too old to
walk the trails himself," which is a flawless reason to need someone else to carry the light.
The man who gives you every power is assembling a vessel.

Mentor-betrayal is a well-worn beat, but it is _earned_ here in a way it usually isn't,
because the mechanics do the work: the player will be able to look at their own mote list and
see that every single entry came from a job Rowan gave them.

**Alternative — your predecessor.** The last recruit who answered the call, who filled up,
and who was broken for it, and survived as something that now intends to see it done
properly. Avoids the mentor cliché, and makes the prologue's voice someone with a genuine
right to the word _sin_. Costs a character you'd have to build from nothing.

Either way, the glitched voice in the prologue is the villain speaking. Keep the glitch to the
proper noun and the sin, and **nowhere else in the game** — if every ominous line is censored
it stops being eerie and becomes a tic.

---

## 7. The prologue

Playable, about four minutes, unwinnable by design.

1. **Black. One line of text:** _The last night of the world, and you are the brightest thing
   in it._
2. **The Heartwood, burning.** The player has full control, every mote they will ever earn,
   and nothing to do with any of it. Let them attack. It does nothing. Let them find that out
   themselves.
3. **Ashling comes down and tears the Heartwood apart.** Scripted. It is not a boss, it is
   weather.
4. **The voice.** `I ███████ shall punish you for your grave sin of ████████████.`
5. **The hero sprite, large, mid-screen** — the shot Shreyansh called for. Not frightened:
   **ready.** This is a person who knows what they did.
6. **Hard cut. A bedroom in Willowbrook. Morning.** The same character, small, yawning, with
   one bolt and no light in them at all.

Then the game starts, and the player spends twenty hours walking toward a thing they have
already seen.

### Two craft notes

- **The glitch must not leak a letter count.** Render it as a fixed-width block of noise that
  re-randomises every few frames. If the player can count the characters in the villain's
  name, a five-letter guildmaster is not a mystery for long.
- **Give the hero a voice.** A silent protagonist cannot be _accused_. One line in the
  prologue — spoken by the version of them that already knows — is worth more than any amount
  of lore.

---

## 8. Feasibility

Honest read, cheapest-first.

**The prologue is cheap, and it is the best idea in the pitch.** Because it is unwinnable
there is no boss AI, no balance pass, and no attack patterns — a large sprite, three scripted
sweeps, a fade. The expensive dragon is the one at the _end_, and the prologue lets you promise
it years before you have to build it.

**Ashling as a real fight is the single most expensive thing in this document.** Build it last.
What makes it affordable: an arena rather than a roaming enemy, a big mostly-static sprite with
scripted phases over real pathfinding, reuse of the existing projectile system, and the
wyrmlings in Region 5 doing the job of teaching its moves.

**Code is not the bottleneck. Art is.** The map generators and the PixelLab pipeline are in
place, so a region's _tiles and logic_ are a known quantity. Every new creature is a fresh art
commission, and that is the thing that will actually set the pace. Budget enemies, not features.

**The warning worth taking seriously:** seven regions is a long project for two people, and the
most common way this exact project dies is at region four with nothing shippable. So:

> **Make Act 3 a real ending.** Build regions 1–3 to a complete, credits-rolling game — the
> Hollow, the first mote, a resolution that satisfies. Then extend into regions 4–7 as a second
> arc.

The prologue makes this painless, because a flash-forward promises a larger story without
owing the player one yet. You get to ship something finished _and_ keep the door open, which
is a position almost nobody in your situation manages to be in.

---

## 9. Decisions needed now

1. **Who is the villain?** Rowan or the predecessor. Blocks all Act 1 dialogue.
2. **Does the sin stay as written** — that the player's own collecting causes it? Everything
   in this document hangs off that one sentence.
3. **Is the Weight just visual, or does it bite?** Prototype before committing.
4. **Does the hero speak?**

Left deliberately open: **what is buried under the Whisperroot.** Region 3 should hint, Region
6 should frighten, and nothing should answer it until you know what the second arc is for.
