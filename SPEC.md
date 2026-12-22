# Gauntle

A daily one-on-one gauntlet of five short puzzles, starting with the day's Wordle answer and the day's Noillirk or Krillion Daily. Static site, no server of its own.

## The day

- A new card starts at midnight where the player is, as Wordle and Crowdict do, so every round is open from the start. Day 1 is 15 December 2026. Two players on the same date have the same card.
- All puzzles are baked ahead into `docs/days/N.txt`, so every player gets the same five. 365 days are baked, then they repeat.
- One attempt per day per browser. Progress, guesses and clocks are saved after every move, so a refresh cannot undo a guess or stop a clock.
- A player who is part way through at the reset can still reload and finish the old card for two hours.

## The line

Red is you, blue is your rival, and a slanted line runs between you on every screen. It is how the game shows a score.

- Each round is a band. Your side lights up when you finish the round, and your rival's when they do.
- Once both have finished, the loser's side goes dark and the line moves towards the loser by the margin.
- With no rival, the line shows your own score out of 100.
- The line across the names at the top moves with the final result.

## Screens

- **Home** is the day's poster: both names, the five bands with the start button in the next one, and the result when the card is done. Below it are the duel, your record and the rules.
- **Slate**: each round opens on its name and rule while its media loads. The clock starts when you press the button. Rounds 3 to 5 are first named here.
- **Round**: the top bar has the five rounds, who took each one, the clock and, on wide screens, what your rival is doing now.
- Light and dark themes follow the device.
- Your record is your day streak, cards finished, average, best total and the last fourteen days. It is kept in the browser. Today's unfinished card does not break a streak.

## Rounds

1. **Five Letters**, always first. The answer is the day's Wordle answer.
2. **Noillirk** or **Krillion Daily**, 50/50 per day.
3. One of **Champion**, **Silhouette**, **Crafting Grid**, **Screenshot**.
4. **Split Second**, a song clip.
5. Tiebreaker, one of **Episode Still**, **Cast List**, **Pin Drop**, **Borders**, **Four by Four**, **Equation**, **In Order**.

Rounds 3 and 5 never repeat the previous day's type. The names of rounds 3 to 5 stay hidden until you reach them.

### Round 1

- `docs/lists/wordle.txt` holds the answers for yesterday to three days ahead. A GitHub Action refreshes it daily. Every copy of the game reads it from the live site.

### Round 2

- Both dailies are from Crowdict, the new name of Noillirk, and run inside the page in a frame: Noillirk is its embeddable Sky Climb (common answers win), Krillion Daily its rare-answer daily. krillion.io does not allow other sites to frame it, so it is not used.
- The frame fills the window with the points box fixed below it. It cannot report a score, so the player types the points it shows, 0 to 2,500.
- Crowdict's Krillion page offers other games too. The one that counts is today's Rare game.
- It has no clock and counts as zero time.
- A card finished after midnight no longer shows the frame, because Crowdict has moved on, but still takes the points.

## Scoring

Each round is worth 0 to 100.

| Round | Score |
| --- | --- |
| Guessing rounds | First try 100, last try 30, even steps between, 0 if missed |
| Tries | Five Letters 6, Champion 8, Silhouette 6, Crafting Grid 8, Screenshot 6, Split Second 7, Episode Still 6, Cast List one per name plus one, Borders 6, Equation 6 |
| Noillirk, Krillion Daily | Points out of 2,500, as a percentage |
| Pin Drop | `100 * exp(-km / 2000)` |
| Four by Four | 100 minus 10 per mistake. Out after 4 mistakes, then 15 per group found |
| In Order | Share of the 21 pairs in the right order, scaled so a coin toss is 0 |

Split Second plays 0.1, 0.5, 1, 2, 4, 8, then 15 seconds.

## Duels

- "Challenge a rival" makes a link, `#vs=<ten character code>`. The first two players to join hold the duel; a third is told it is full.
- The duel carries on every day, keeps a running series, and shows who won each of the last fourteen days. A player can hold several duels. Leaving one takes two presses.
- The higher score wins a round; equal scores draw it. Most rounds won wins the day, then total points, then total time.
- You see which round your rival is on, but a round's score only once you have finished that round.
- Each player publishes one note per duel per day to public Nostr relays (kind 30078, replaceable), encrypted with a key derived from the duel code. Nothing else leaves the browser.
- Results can be shared as text or as a picture. Neither gives away an answer. Phones open the share sheet, computers copy, and the picture is saved as a file where copying is blocked.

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

Everything is in the browser, so a determined player can read answers from the files or clear storage to play again. The points for round 2 are taken on trust. Day files are scrambled only so answers are not visible at a glance.
