# Gauntle

A daily one-on-one tournament. Two knights fight over five short puzzles, starting with the day's Wordle answer and the day's Noillirk or Krillion Daily. Static site, no server of its own.

## The day

- A new card starts at midnight where the player is, as Wordle and Crowdict do, so every round is open from the start. Day 1 is 15 December 2026. Two players on the same date have the same card.
- All puzzles are baked ahead into `docs/days/N.txt`, so every player gets the same five. 365 days are baked, then they repeat.
- One attempt per day per browser. Progress, guesses and clocks are saved after every move, so a refresh cannot undo a guess or stop a clock.
- A player who is part way through at the reset can still reload and finish the old card for two hours.

## Opponents

- There is always one. A **champion** holds the field each day of the week, and they get harder from Monday to Sunday: Pip the Page, Brother Odo, Miller Joan, Dame Maud, Sir Bertram, the Black Knight, Queen Ysolde.
- Champions are played by the computer, and the rules say so. Their results come from the day number, so everyone meets the same champion with the same results. They play Five Letters for real, and the other rounds by dice weighted by skill. Some have a best and a worst round.
- **Friends** duel by link. One card counts against the champion and every friend at once. The player chooses who to face, and can change at any time.

## The field

- Two knights stand on a 3D tournament field, you on the left. Their shields show each player's own arms: two colours, a pattern, an emblem and a helmet. New players get random arms and can change them, with their name, at any time.
- A shield is made of five pieces, one per round. The loser of a round has that piece smashed off, and it stays on the grass.
- The five rounds run from early morning to night, on the field and in the colours of the page.
- At the end the loser falls and the winner celebrates. With no WebGL, two flat shields stand in for the field.

## Flow

1. **Field**: who you face, the five rounds and the start button.
2. **Before a round**: its name and rule, while its media loads. The clock starts when you press the button. Rounds 3 to 5 are first named here.
3. **The round** fills the window. You see whether your rival has finished it, and nothing about how.
4. **The clash**: both players' tries appear side by side as they happened, sped up to two seconds, then the knights meet and the result shows. It can be skipped.
5. If a friend has not finished the round, their clash waits. It plays by itself if you are looking, or under **Watch** later. Their result for a round stays hidden until you have watched it.
6. **The result**: who won the day, sharing, and who holds the field tomorrow.

**Record** shows the day streak, cards finished, champions beaten, the last fourteen days and the score against each champion. **Opponents** lists the champion and each friend with the days won and lost. Both are kept in the browser.

## Who wins

- The better result takes a round. If they are level, the faster player takes it, except where both missed or the round has no clock. Then it is drawn and no shield breaks. Duels from before day 10 keep their old results, where level rounds were drawn.
- Most rounds won wins the day. If that is level: total points, then total time.
- Results are shown in the round's own terms, such as tries, points or kilometres. Underneath, each is a score from 0 to 100.

| Round | Score |
| --- | --- |
| Guessing rounds | First try 100, last try 30, even steps between, 0 if missed |
| Tries | Five Letters 6, Champion 8, Silhouette 6, Crafting Grid 8, Screenshot 6, Split Second 7, Episode Still 6, Cast List one per name plus one, Borders 6, Equation 6 |
| Noillirk, Krillion Daily | Points out of 2,500, as a percentage |
| Pin Drop | `100 * exp(-km / 2000)` |
| Four by Four | 100 minus 10 per mistake. Out after 4 mistakes, then 15 per group found |
| In Order | Share of the 21 pairs in the right order, scaled so a coin toss is 0 |

## Rounds

1. **Five Letters**, always first. The answer is the day's Wordle answer.
2. **Noillirk** or **Krillion Daily**, 50/50 per day.
3. One of **Champion**, **Silhouette**, **Crafting Grid**, **Screenshot**.
4. **Split Second**, a song clip of 0.1, 0.5, 1, 2, 4, 8, then 15 seconds.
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

## Duels

- **Throw down the gauntlet** makes a link, `#vs=<ten character code>`. The first two players to join hold the duel; a third is told it is full.
- The duel carries on every day and keeps a running score. A player can hold several duels. Leaving one takes two presses.
- Each player publishes one note per duel per day to public Nostr relays (kind 30078, replaceable), encrypted with a key derived from the duel code. It holds their name, arms, results, and each try with its time. Nothing else leaves the browser. Tries are kept for three days, results for good.
- Results can be shared as text or as a picture of the field. Neither gives away an answer. Phones open the share sheet, computers copy, and the picture is saved as a file where copying is blocked.

## Sound

Hits, horns and the crowd are made in the browser and start only after a press. **Sound off** silences them, but not the songs in round 4.

## Keyboard

| Key | Action |
| --- | --- |
| Letters, digits, `+ - * / =` | Type in Five Letters and Equation |
| Enter | Submit, choose the highlighted name, or press the next button |
| Backspace | Delete |
| Up, Down | Move through suggestions |
| Arrows | Look around in Pin Drop, or move the map, whichever is focused |
| Enter on the map | Put the pin in the middle |
| Escape | Close a window |

## Local testing

`?day=N` opens any day, on localhost only.

## Not protected

Everything is in the browser, so a determined player can read answers from the files or clear storage to play again. The points for round 2 are taken on trust. Day files are scrambled only so answers are not visible at a glance.
