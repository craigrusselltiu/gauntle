# Gauntle

A daily one-on-one gauntlet of five short puzzles. Static site, no server of its own.

## The day

- A new card starts at 00:00 UTC. Day 1 is 15 December 2026.
- All puzzles are baked ahead into `docs/days/N.txt`, so every player gets the same five. 365 days are baked, then they repeat.
- One attempt per day per browser. Progress, guesses and clocks are saved after every move, so a refresh cannot undo a guess or stop a clock.
- A player who is part way through at the reset can still reload and finish the old card for two hours.

## Rounds

1. **Five Letters**, always first.
2. **Rare Catch** or **Crowd Pleaser**, 50/50 per day.
3. One of **Champion**, **Silhouette**, **Crafting Grid**, **Screenshot**.
4. **Split Second**, a song clip.
5. Tiebreaker, one of **Episode Still**, **Cast List**, **Pin Drop**, **Borders**, **Four by Four**, **Equation**, **In Order**.

Rounds 3 and 5 never repeat the previous day's type. A round's name stays hidden until you reach it. Media loads before the clock starts.

## Scoring

Each round is worth 0 to 100.

| Round | Score |
| --- | --- |
| Guessing rounds | First try 100, last try 30, even steps between, 0 if missed |
| Tries | Five Letters 6, Champion 8, Silhouette 6, Crafting Grid 8, Screenshot 6, Split Second 7, Episode Still 6, Cast List one per name plus one, Borders 6, Equation 6 |
| Rare Catch | Average of 7 prompts. By rank from obvious to obscure: top 15% 10, to 40% 30, to 65% 60, to 88% 85, rest 100 |
| Crowd Pleaser | Average of 7 prompts. By rank: 100, 85, 70, 55, 45, 6th to 8th 30, 9th to 12th 20, others 10 |
| Pin Drop | `100 * exp(-km / 2000)` |
| Four by Four | 100 minus 10 per mistake. Out after 4 mistakes, then 15 per group found |
| In Order | Share of the 21 pairs in the right order, scaled so a coin toss is 0 |

Prompts in round 2 last 25 seconds. A wrong answer can be retried; one accepted answer ends the prompt. Plurals and small typos are accepted.

Split Second plays 0.1, 0.5, 1, 2, 4, 8, then 15 seconds.

## Duels

- "Challenge a rival" makes a link, `#vs=<ten character code>`. The first two players to join hold the duel; a third is told it is full.
- The duel carries on every day, keeps a running series, and shows how yesterday ended. A player can hold several duels.
- The higher score wins a round; equal scores draw it. Most rounds won wins the day, then total points, then total time.
- You see which round your rival is on, but a round's score only once you have finished that round.
- Each player publishes one note per duel per day to public Nostr relays (kind 30078, replaceable), encrypted with a key derived from the duel code. Nothing else leaves the browser.
- Results can also be copied as text.

## Keyboard

| Key | Action |
| --- | --- |
| Letters, digits, `+ - * / =` | Type in Five Letters and Equation |
| Enter | Submit, choose the highlighted name, or press the next button |
| Backspace | Delete |
| Up, Down | Move through suggestions |
| Arrows | Look around in Pin Drop, or move the map, whichever is focused |
| Enter on the map | Put the pin in the middle |

## Local testing

`?day=N` opens any day, on localhost only.

## Not protected

Everything is in the browser, so a determined player can read answers from the files or clear storage to play again. Day files are scrambled only so answers are not visible at a glance.
