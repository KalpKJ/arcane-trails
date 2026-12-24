# Arcane Trails — The World

The mythology, the power system, the regions, the bestiary, and the endgame.
`STORY.md` covers the opening and the act-by-act structure; this is the thing underneath it.

Built out from the prologue Kalp and his co-author designed: the dragon, the glitched
accusation, and the cut to a bedroom. Everything here is downstream of that idea.

---

## 1. The secret (read this first, tell no one)

**The light you spend the whole game collecting is what lets the disaster happen.**

Every power past your basic attack is Whisperroot light, pulled out of the ground and
carried in your body. By the last act you are the brightest thing in the world. You are not
a hero who got strong — you are a **cup that got full**, and someone has been waiting for
you to finish filling.

The dragon in the prologue is not razing the world. It came for the **vessel** — and the
Heartwood burns because somebody full of light was standing next to it.

The prologue is a past event: the vessel before you, fifty years ago, broken open by the
Master when he turned out not to be strong enough. The player will assume they are watching
their own future, because they are holding the controller. They are watching their job
description.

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
name. Use that. Find the name carved somewhere in Region 3 long before the player learns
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
  Pokémon's badge-and-HM loop and it is the cheapest way to make five regions feel like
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

Five, each a **main place with several areas around it**, escalating from pastoral to mythic.
Each is somewhere the Whisperroot surfaces, and each is more wrong than the last. The first is
built. The second has its first area. [regions.ts](../src/data/regions.ts) holds the grouping.

| #   | Region                    | Main place and areas                                                                                                                                                                                | Mote                                                 | Status           |
| --- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------- |
| 1   | **Willowbrook**           | The village. Around it, **Whispering Woods** (animals behaving like they're being told to), **Whisperroot Hollow** under them, and the **Glade** above. Home, until you look at it properly.        | **Light Orb**                                        | Built            |
| 2   | **The Drowned Steps**     | A flooded stone stairway going down further than it should, with the roots running _through_ the masonry. Reached through **the Redwash**, a drowned guild road. First proof you are not the first. | Something that parts or stills water                 | The Redwash only |
| 3   | **Cinderfen**             | A burned region where nothing has rotted. Everything is still standing, and all of it is black. A dragon was kept here. Its name is carved on the kennel wall.                                      | Something that survives or redirects fire            | —                |
| 4   | **The Lantern Sepulchre** | The Kindlers' buried city, lit from inside by its own dead. They greet you. They have been expecting a recruit. **This is where the player works out the twist.**                                   | Something taken off a thing that used to be a person | —                |
| 5   | **The Heartwood**         | Daylight, open sky, the largest living thing in the world — and the player already knows exactly how this ends, because they watched it in the first five minutes.                                  | —                                                    | —                |

### Great roots

Where a great root breaks the surface alive, the ground around it is ordinary. Where one is cut,
it isn't. Willowbrook has had two. The one in the **Hollow** was cut so long ago that it has gone
to stone: the slimes, the wolves and the Mire Heart are all what grew up around it. The one in the
**Glade** is alive when the player first sees it, and they watch it broken. Its light takes about
a minute to drain, and then the two look the same. They are roots, never trees. The Heartwood is
the only tree.

### What the Redwash tells the player

Nothing in it is locked. Three things were left behind, each gone once it has been read, and the
road ends at the stairs.

In order, and never more than this: there was a contract like yours fifty years ago, word for
word, not signed by Rowan. Something older than the guild carved a person with light running out
of their hands. The man in grey empties lamps and shuts them carefully afterwards. The stairs were
built around the roots, and there is a light on at the bottom. Rowan explains the contract away,
and Hessa remembers a boy who glowed.

The template, which is what makes the next region affordable:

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

Ordinary creatures give no warning before they attack. Bosses always do, on the ground.

| Enemy               | Family        | The question it asks                                                                                                                        |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Slime**           | Feral         | Can you keep your distance? (Hops without warning, then has to gather itself.) — built                                                      |
| **Wolf**            | Feral         | Can you keep moving? (Leap, punishes standing still.) — built                                                                               |
| **Mire Heart**      | Lumen-touched | Can you fight in the dark? — built                                                                                                          |
| **Thresher**        | Feral         | Can you fight something that doesn't flinch? Ignores knockback, so kiting stops working. Asleep in the mud until woken. — built             |
| **Wisp-hound**      | Lumen-touched | Can you fight something faster than you? Only vulnerable right after it lunges.                                                             |
| **Rootling**        | Lumen-touched | Can you prioritise? Harmless alone; it is digging, and if you let it finish it wakes the nearest sleeper and is gone down the hole. — built |
| **Husk-bearer**     | Lumen-touched | Can you give up your light? Shielded until you spend a mote on it. Makes the resource a tactical choice, not a key.                         |
| **Choirman**        | Lumen-touched | Will you kill something that talks to you politely? A walking Kindler. It greets you by the name of a recruit six hundred years dead.       |
| **Cinder-wyrmling** | Lumen-touched | Can you handle the dragon's shape at a small scale? Teaches Ashling's moveset so the final fight is read, not memorised.                    |

That last one is a real design trick worth keeping: **teach the final boss's vocabulary in
the region before it**, so the hardest fight in the game feels legible instead of unfair.

---

## 6. The villains

Two of them, on two tiers. The separation is what makes the story work.

Their shared goal: gather the Whisperroot's light into a single body, break that body to
release it, and wake what the light has been keeping asleep. The player is the cup. Ashling
is the hammer.

### Rowan — mid-game reveal, late-game companion

He sends you on every contract. He hands you the ability that ends Act 1. He is "too old to
walk the trails himself," which is a flawless reason to need someone else to carry the light.
The man who gives you every power is assembling a vessel, and the player can check this
themselves: every entry on their mote list came from a job he gave them.

**He did not break the last vessel — he watched his master do it and said nothing.**
Complicity, not murder. That distinction is doing a lot of work: it is the only reason a
player who saw the prologue can later accept him as a companion.

His cause is genuinely good and he may be right about the stakes. He is wrong about the
method, and about you. What flips him is **having to watch it happen a second time**.

### The Master — endgame, never named

Rowan's teacher. The voice in the prologue. Still alive, unhurried, patient in the way of a
man who has already failed once and expects to be right eventually. He does not think of a
vessel as a person, and his first line in the game tells you so: he accuses his dying vessel
of the sin of **weakness**.

**You never learn his name because Rowan will not say it.** That is what keeps the
censorship alive for twenty hours instead of five minutes. Keep the glitch to his name and
the sin, in the prologue only, and **nowhere else in the game** — if every ominous line is
censored it stops being eerie and becomes a tic.

The berserk final form belongs to him, not to the man you forgave.

---

## 7. The prologue

A **cutscene**, about half a minute, skippable. **Fifty years ago**, though nothing says so.

It was specced as a playable scene; Kalp decided it plays as a cutscene instead. The beats
are unchanged, but nobody holds the controller for them, so there is no vessel to steer, no
arena to walk and no attack that does nothing. It is built in `src/scenes/CutsceneScene.ts`
with overlapping animation and sound cues in `src/scenes/prologue/`.

1. **Black. One line of text:** _The last night of the world, and you are the brightest thing
   in it._
2. **The Heartwood, burning.** Held long enough to be read, and no longer. The vessel is small
   against it.
3. **Ashling comes down and tears the Heartwood apart.** Scripted. It is not a boss, it is
   weather.
4. **The voice.** `I ███████ shall punish you for your grave sin of ████████.`
5. **The vessel, large, mid-screen** — the shot his co-author called for. Not frightened:
   **ready.** A person who knows exactly what is about to happen to him.
6. **He is broken open.** The screen blows white, then goes almost black, and holds there
   while his last thought comes up:

   > ...not me, then. Someone after me.
   >
   > Whoever you are — don't let him tell you it's a job.

7. **Hard cut. A bedroom in Willowbrook. Morning.** No fade: the jump to the present only
   lands if it is abrupt. A different character, small, with no light in him at all.

Four minutes later Rowan hands him the trial contract. Five slimes, south road. A job.

### Three craft notes

- **The vessel fights with light, not a weapon.** No staff and no bow — a full vessel has
  motes, not gear. That is what lets the scene read as "me, later" whichever Discipline the
  player picked, while staying a fair clue that it never was.
- **The glitch must not leak a letter count.** Render it as a fixed-width block of noise that
  re-randomises every few frames. If the player can count the characters, a mystery with a
  fixed-length name does not stay one.
- **Give both of them a voice.** A silent protagonist cannot be accused of anything, and the
  dying thought is the single highest-value piece of text in the game.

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
wyrmlings in Region 3 doing the job of teaching its moves.

**Code is not the bottleneck. Art is.** The map generators and the PixelLab pipeline are in
place, so a region's _tiles and logic_ are a known quantity. Every new creature is a fresh art
commission, and that is the thing that will actually set the pace. Budget enemies, not features.

**The warning worth taking seriously:** five regions is a long project for two people, and the
most common way this exact project dies is at region two with nothing shippable. So:

> **Make Act 3 a real ending.** Build region 1 to a complete, credits-rolling game — the
> Hollow, the first mote, a resolution that satisfies. Then extend into regions 2–5 as a second
> arc.

The prologue makes this painless. A past event promises a larger story without owing the
player one yet — it is history, and history does not have to be resolved by the credits. You
get to ship something finished _and_ keep the door open, which is a position almost nobody in
your situation manages to be in.

**Dialogue choices are contained work, not a system rewrite.** `DialogueScene` and the NPC
line data already gate on story state, so a choice is a new node type and a flag. The
discipline is in the design, not the code: choices change how people treat you, never what
happens, with one real branch at the very end. See `PITCH.md`.

---

## 9. Decisions

Settled, and nothing in Act 1 is blocked any more: the prologue is a past event, the villains
are Rowan (complicit, redeemable) and the Master (never named), the sin is the player's own
collecting, and the hero speaks. `PITCH.md` holds the story those decisions add up to.

Still open:

1. **Is the Weight just visual, or does it bite?** Prototype in one region before committing.
   A difficulty knob that punishes the player for playing well is easy to get wrong.
2. **Act 4's mote.** Obstacle first, then the mote that clears it, then where that obstacle
   gets retrofitted into region 1.
3. **What the Master is like in person.** Late arrival, so it can wait — but not past the point
   where Rowan starts having to talk about him.
4. **What is buried under the Whisperroot.** Region 1 hints, Region 4 frightens, and nothing
   answers it until we know what the second arc is for.
