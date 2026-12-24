# Arcane Trails — Story and Progression

The design foundation: what the world is, what the player wants, and the order in which
they earn their power. Everything in `src/data/` should be able to point back to a line here.

This is a working document. Change it when the game changes.

`WORLD.md` holds the mythology, the power system, the regions, the bestiary and the
endgame — including the prologue's secret, which the rest of this document quietly serves.

---

## 1. The premise

**Willowbrook sits on top of the Whisperroot.**

The Whisperroot is an old root network running under the woods. It carries light the way
roots carry water. Where it reaches the surface it grows **lumen crystals** — and anything
living near that light stays calm, slow, ordinary. That is the only reason a village this
small has survived this long at the edge of a forest this big.

**The Whisperroot is going dark.** Nobody knows why yet. The crystals along the east road
went out one by one over the last season, and the things in the woods have been getting
bolder ever since. Slimes on the road. Wolves at the treeline. People are starting to
leave.

**The Adventurers' Guild** is one building and one man, Guildmaster Rowan. Its actual job
was never monster-hunting — it was maintaining the crystals along the trails. Rowan is too
old to walk the trails himself now, and the guild is down to taking whatever recruits turn
up.

You are the recruit who turned up.

### Why you have powers

You don't, not really — not at the start. You have the one trained skill of your
discipline and nothing else:

- **Arcanist** — you can push force through a staff. One bolt. That's an apprentice's trick.
- **Hunter** — you can shoot straight. That's not magic at all.

Everything beyond that is taken from the Whisperroot. When something has been feeding on
the roots and you put it down, the light it swallowed is yours. That is the whole
progression spine, and it's why the game is called _Arcane Trails_: the trails are the
roots, and walking them is how you grow.

### What you want

Three goals, in widening circles, so the player always knows what they're doing:

1. **Right now** — pass the trial contract and become a real guild member.
2. **This act** — find Elin, the herbalist, who went into the woods and didn't come back.
3. **The game** — find out what is draining the Whisperroot, and relight it.

---

## 2. The earning rule

> **The player starts the game with their basic attack and nothing else.
> Every other power is handed over by a named character or taken off a boss.**

This is the rule the current build breaks, and it is the single most important thing to fix.
Today `ClassDef.ability` is live from the first frame and levelling only grants
`{ maxHp, maxResource }`, so nothing in the game ever feels given to you.

| Power                                     | How it's earned                                          | When         |
| ----------------------------------------- | -------------------------------------------------------- | ------------ |
| Basic attack (Arcane Bolt / Arrow)        | You arrive with it                                       | Start        |
| Dodge                                     | Practice on the way to the hall                          | Opening      |
| Class ability (Fireball / Piercing Arrow) | **Rowan teaches it** when you turn in the trial contract | End of Act 1 |
| Light Orb                                 | **Taken from the Mire Heart** in the Hollow              | End of Act 3 |
| Act 4+ spells                             | Each act's boss                                          | Later        |

Two rules that follow from it:

- **A locked power must be visible.** The ability slot in the HUD shows as an empty,
  outlined socket from the first second. The player should want to fill it before they know
  what goes in it.
- **Every utility spell is also a key.** Light Orb wakes lumen crystals, which open the
  barrier. The next spell opens the next kind of obstacle — and some of those obstacles get
  placed in maps the player has _already walked through_, so the world reopens as they grow.
  (Pokémon's badge-and-HM loop. It's the cheapest way to make three maps feel like six.)

---

## 3. The opening, beat by beat

The first ten minutes is the whole problem the player currently has. Here is the fix, in
order. Nothing here needs a new map or a new enemy.

**1. Title screen.** A new scene, split out of `ClassSelectScene`. Logo over the dark
treeline, lumen motes drifting up. Menu: _New Game · Continue · Settings · Credits_.
Right now the game opens on a class-select grid, which reads as a settings page.

**2. The prologue.** Four minutes, playable, unwinnable, and — though nothing says so —
fifty years ago: the Heartwood burning, Ashling coming down, the glitched accusation, the
vessel's dying thought, and a hard cut to a bedroom on an ordinary morning. Full beat list
and the three craft notes that keep it from leaking the twist are in `WORLD.md` §7. This
replaces the text cards an earlier draft of this document called for — a scene the player
holds the controller for is worth more than four sentences they skip.

The dying thought is the one piece of text to get right: it warns the player not to let
anybody tell them this is a job, and then beat 4 below is Rowan handing them a job.

**3. Home.** You wake in pyjama trousers in the northwest cottage. Walk to the wardrobe on the
north wall and interact to put on your own clothes. You are a recruit: no class, no weapon,
and Tobin will not sell to you.

**4. Signing on.** Rowan has been teaching you for a while. At his desk he asks whether you are
ready to register, and you can say no. Say yes and he asks which weapon you are most
comfortable with. That is class select, in fiction, with your clothes changing as you come back
to the desk. He gives you the test in the same breath.

**5. The test.** The `slime-bounty` quest. Five slimes on the east road, and their cores as
proof, because anyone can say they killed five. Rowan buys the cores for the bounty.

**6. The reward — this is the important beat.** You turn the contract in and Rowan teaches
you your class ability. The empty HUD socket fills in. This should get a sound, a pause,
and a moment of screen attention; it is the first thing in the game the player earned.

**7. The hook.** Mira stops you: Elin, who keeps the herb shop, hasn't come back from the woods. The east
gate opens for the first time. Act 1 ends.

**After the Hollow.** Elin goes back to her shop, not to a spot beside the guild. She sells a
handful of herbs that refill when you have been out on the trails, and asks for four slime
cores. That favour (`elins-elixirs`) is a side quest: it runs beside the story and never blocks it.

**After the Glade.** Rowan sends you up _The Red Road_ (`the-red-road`), past the dead root and
out of Willowbrook's region for the first time. Three things somebody left behind to find,
and a stairway nobody can go down yet. Nothing is locked: the way through is the puzzle. See `WORLD.md` §4 for what it may and may not tell.

---

## 4. Act structure

Each act is the same template, which is what makes more of them affordable:

> **a new area → a new enemy that asks a new question → a boss → a spell that is also a key
> → old areas reopen**

| Act                       | Area               | Earned        | Status                          |
| ------------------------- | ------------------ | ------------- | ------------------------------- |
| 1 — The Trial             | Willowbrook        | Class ability | Content exists, framing doesn't |
| 2 — The Missing Herbalist | Whispering Woods   | Better weapon | `missing-herbalist` exists      |
| 3 — Into the Hollow       | Whisperroot Hollow | **Light Orb** | `into-the-hollow` exists        |
| 4–7                       | See `WORLD.md` §4  | One mote each | Designed, not built             |

Acts 1–3 are already built as quests. They need the opening, the gating, and an ending.

**Act 3 has to be a real ending.** Regions 2–5 are a second arc, and the most likely way
this project dies is reaching region two with nothing shippable. The prologue makes that
painless: a past event promises a bigger story without owing the player one yet.

### Gating

Area transitions should be shut until the act that opens them is done. A closed gate with a
reason ("Rowan won't sign off on the woods until you've passed your trial") teaches the
player that the world has a shape and that progress is what changes it.

---

## 5. Scope

Pokémon Emerald is thirty hours and was made by a studio. This is two people and no budget.

**The target is a complete two-to-three hour game with a real ending and credits.** A short
arc that is finished beats a long one that is abandoned. `CreditsScene` already exists; the
job is to earn the right to roll it.

---

## 6. Open questions

Levelling and the cause of the dimming are both settled in `WORLD.md` (levels are gates,
not progression; the dimming is deliberate). What's left here:

- **Act 4's mote.** Decide the _obstacle_ first, then the mote that clears it, then the
  places in Willowbrook and the Woods where that obstacle gets retrofitted.
- **The remaining open decisions in `WORLD.md` §9.** None of them block Act 1 any more; the
  villain, the prologue and the hero's voice are all settled.
