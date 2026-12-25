# Arcane Trails — The World

The mythology, the power system, the regions, the bestiary, and the endgame.
`STORY.md` covers the opening and the act-by-act structure; this is the thing underneath it.

Built out from the prologue Kalp and his co-author designed: the dragon, the failed
vessel, and the cut to a bedroom. Everything here is downstream of that idea.

---

## 1. The secret (read this first, tell no one)

**The light you spend the whole game collecting is what lets the disaster happen.**

Every power past your basic attack is Whisperroot light, pulled out of the ground and
carried in your body. By the last act you are the brightest thing in the world. You are not
a hero who got strong — you are a **cup that got full**, and someone has been waiting for
you to finish filling.

The dragon in the prologue is not razing the world. It came for the **vessel** — and the
capital burns because somebody full of light was standing in it.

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

**Two energies run through it.** The **light** is pure: it gives life and power, and it holds
the sleeper down. The **dark** leaks up from the sleeper and turns minds and bodies savage. They
run together, and nobody has separated them. Break a root and the light drains while the dark
gets out, which is why a forest without light fills with monsters.

**The Heartwood** is the only place the Whisperroot still breaks the surface as a living
tree. It is a day's walk from nowhere, it is the size of a cathedral, and it is the last
thing standing between the world and a very long night.

### The Kindlers

Somebody did all of this before.

The Kindlers were the civilisation that worked out how to draw the light up out of the roots
and hold it in a human body. They built lantern-cities. They were, by every account that
survives, magnificent. They were never satisfied, and they took too much.

Six hundred years ago the dark that came with it turned most of them. They are still down in
their buried city: **mindless savages**, glowing from the inside.

They are what the player could become, and the player meets them two regions before the game
says so out loud. That is on purpose. **The best version of this twist is the one the player
works out before a character explains it.**

**The ones who fled** gave the power up and hid. Their descendants still hide. Rowan is one of
them, and they think he is dead.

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

### Temper — what keeps you yourself

How well a body resists the dark. Some of the old Kindlers had enough to use the power all
their lives; many of the later ones turned almost at once. The player has a great deal of it,
which is why Rowan chose them.

It is a word in the story, not a stat. Rowan may praise the player's temper early on, and it
should pass for small talk.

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
| 4   | **The Lantern Sepulchre** | The Kindlers' buried city, lit by the savages they turned into, who glow the way you do. **This is where the player works out the twist.**                                                          | Something taken off a thing that used to be a person | —                |
| 5   | **The Heartwood**         | Daylight, open sky, the largest living thing in the world — and the player already knows exactly how this ends, because they watched it in the first five minutes.                                  | —                                                    | —                |

### Great roots

Where a great root breaks the surface alive, the ground around it is ordinary. Where one is cut,
it isn't. Willowbrook has had two. The one in the **Hollow** was cut so long ago that it has gone
to stone: the slimes, the wolves and the Mire Heart are all what grew up around it. The one in the
**Glade** is alive when the player first sees it, and they watch it broken. Its light takes about
a minute to drain, and then the two look the same. The violet that raises the wolf there is the
dark getting out. They are roots, never trees. The Heartwood is the only tree.

### What the Redwash tells the player

Rowan assigns the inspection when you report the Ashen Howl’s death. He remembers the
cave as safe. With the Whisperroot cut, the creatures it kept below have surfaced.

The three finds can come in any order. A fifty-year-old contract repeats your orders word
for word. A carving shows light pouring from someone’s hands. Grey wool and an empty lamp
mark a campsite. The third find triggers a voice to the north. Checking the steps early
still leaves that encounter available.

At the flooded stairs, the wounded man in grey knocks you down. Rowan intervenes. The man
knows Rowan’s name and asks him to turn back. Leave their history unresolved. Elin treats
you with moonleaf at home, where Rowan takes the report and awards the Fen Waders.
The Drowned Steps remain flooded.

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

| Enemy               | Family        | The question it asks                                                                                                     |
| ------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Slime**           | Feral         | Can you keep your distance? (Hops without warning, then has to gather itself.) — built                                   |
| **Wolf**            | Feral         | Can you keep moving? (Leap, punishes standing still.) — built                                                            |
| **Mire Heart**      | Lumen-touched | Can you fight in the dark? — built                                                                                       |
| **Thresher**        | Feral         | Can you fight something that doesn't flinch? Step out of the marked charge lane and hit it while it turns. — built       |
| **Wisp-hound**      | Lumen-touched | Can you fight something faster than you? Only vulnerable right after it lunges.                                          |
| **Rootling**        | Lumen-touched | Can you prioritise? Interrupt its digging to stop a call. With no sleepers nearby it flashes amber and lunges. — built   |
| **Husk-bearer**     | Lumen-touched | Can you give up your light? Shielded until you spend a mote on it. Makes the resource a tactical choice, not a key.      |
| **Choirman**        | Lumen-touched | Can you kill what you might turn into? A fallen Kindler: savage, mindless, and glowing the way you do.                   |
| **Cinder-wyrmling** | Lumen-touched | Can you handle the dragon's shape at a small scale? Teaches Ashling's moveset so the final fight is read, not memorised. |

That last one is a real design trick worth keeping: **teach the final boss's vocabulary in
the region before it**, so the hardest fight in the game feels legible instead of unfair.

---

## 6. The villains

Two of them, on two tiers, and a third man working against them both. The separation is what
makes the story work.

Their shared goal: gather the Whisperroot's light into a single body, break that body to
release it, and wake what the light has been keeping asleep. The player is the cup. Ashling
is the hammer.

### Rowan — mid-game reveal, late-game companion

He sends you on every contract. He hands you the ability that ends Act 1. He is "too old to
walk the trails himself," which is a flawless reason to need someone else to carry the light.
The man who gives you every power is assembling a vessel, and the player can check this
themselves: every entry on their mote list came from a job he gave them.

**He is a Kindler**, from a late generation of the ones who fled. He thought they were wrong to
give the power up. He wanted it for himself, to grow strong and not to die, so he disappeared
and began to study the roots. He found the two energies, and that he could neither handle them
nor pull them apart. Then he found Temper, and that he did not have enough of it. So he needs
someone who does.

**He did not break the last vessel — he watched his master do it and said nothing.**
Complicity, not murder. That distinction is doing a lot of work: it is the only reason a
player who saw the prologue can later accept him as a companion.

He now tells himself it is all to save the roots, and he half believes it. He may be right
about the stakes. He is wrong about the method, and about you. The reveal is which reason came
first. What flips him is **having to watch it happen a second time**.

### The Master — endgame, never named

Rowan's teacher. The man in the black hood in the prologue. Still alive, unhurried, patient in
the way of a man who has already failed once and expects to be right eventually. He does not
think of a vessel as a person, and his first lines in the game tell you so: he calls his own a
disappointment and a failure, and says he will find another.

**You never learn his name because Rowan will not say it.** That keeps him a figure for twenty
hours instead of five minutes.

The berserk final form belongs to him, not to the man you forgave.

### The man in grey — wrong, not wicked

He destroys roots, and means to destroy them all. He knows what their power does to people, and
if there are no roots, nobody can use it and lose themselves. **He is right about the power and
wrong about the cost:** the roots are what keeps the world ordinary, so every one he breaks
fills another forest with monsters.

He is not the Master. The Master wants the light gathered; he wants it gone. At the flooded steps
he knows Rowan's name and asks him to turn back. That is all the game has said about the two of
them so far.

---

## 7. The prologue

A **cutscene**, about ninety seconds, skippable. **Fifty years ago**, though nothing says so.
Captions, music and effects; nobody speaks aloud. The shots and their timings are in
[timeline.ts](../src/scenes/prologue/timeline.ts).

1. **Black:** _The incident that went unnoticed, but changed how the world flows._
2. **A capital city burning**, people running and screaming.
3. **Ashling over the city**, throwing fire.
4. **The young adventurer's face**, frightened and desperate. On the castle wall the dragon's
   face rises over the battlements while his spell fails twice, then catches.
5. **A man in a black hood** floats down onto the dragon's head. _A disappointment, that's
   what you are. A failure. Alas, I shall remove you from existence and seek for another
   vessel._ His staff rises and the dragon begins to charge.
6. **From behind the adventurer:** _I've failed... But I hope... if not me, then someday,
   someone will put an end to this misery._
7. **The attack.** The screen is swallowed by flame, then black, with a second of silence.
8. **Morning in Willowbrook.** The player's character asleep, birds and wind. He sits up,
   yawns: _Today is the day, I begin my adventure._
9. **Lessons with Rowan**, remembered: as a boy, a spar he loses, meditation, a spell.
   _Old man Rowan has taught me a lot. Now it's time I become an adventurer, when he needs
   someone to help out the guild and the village._
10. **He gets out of bed**, and the game begins.

The man says "vessel" out loud. The word is heard once, unexplained; what a vessel is and who
chose this one stay hidden.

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
are Rowan (a Kindler, complicit, redeemable) and the Master (never named), the man in grey
breaks roots to protect people, the roots carry light and dark, resisting the dark is Temper,
the sin is the player's own collecting, and the hero speaks. `PITCH.md` holds the story those
decisions add up to.

Still open:

1. **Is the Weight just visual, or does it bite?** Prototype in one region before committing.
   A difficulty knob that punishes the player for playing well is easy to get wrong.
2. **Act 4's mote.** Obstacle first, then the mote that clears it, then where that obstacle
   gets retrofitted into region 1.
3. **What the Master is like in person.** Late arrival, so it can wait — but not past the point
   where Rowan starts having to talk about him.
4. **What is buried under the Whisperroot.** Region 1 hints, Region 4 frightens, and nothing
   answers it until we know what the second arc is for.
5. **Where the man in grey gets his magic**, given what he thinks of the roots' power, and **how he
   knows Rowan**.
6. **Whether light and dark can be separated**, and what Rowan himself gets out of a full vessel.
