# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## v2.0.0 - 2026-12-24

The game rebuilt as a tournament. The puzzles, saved cards and duels carry over.

### Added

- A 3D tournament field with two knights. The loser of each round has a piece smashed out of their shield.
- A champion to fight every day, played by the computer, harder from Monday to Sunday. A friend is no longer needed.
- Both players' tries, side by side, after every round.
- Your own shield: two colours, a pattern, an emblem and a helmet. Your rival sees it.
- Clashes wait for you if your friend plays later, and can be watched one after another.
- Your record against each champion.
- Sound effects, with a switch.

### Changed

- A level round goes to the faster player, and is drawn only if both missed or it has no clock. Duels from before day 10 keep their results.
- Results are shown as tries, points or distance in place of a score out of 100.
- One card counts against the champion and all your friends, and you choose who to face.
- Every round has a new layout with the clue on one side and your tries on the other.
- The colours run from morning in round 1 to night in round 5, in place of the light and dark themes.
- The shared picture shows the field.

### Removed

- Totals out of 500, and the line between red and blue.

## v1.3.0 - 2026-12-23

### Added

- Your record: day streak, cards, average, best and the last fourteen days.
- Duel history: who won each of the last fourteen days.
- Share a result as a picture. On phones, results and duel links open the share sheet.
- A dark theme that follows the device.
- A preview picture when a link is sent, and icons for adding Gauntle to a home screen.

### Changed

- New design built on one line between red and blue, which moves with every score. It moves live when your rival finishes a round.
- Each round opens on a full-screen slate with its rule, and the top bar shows who took each round and what your rival is doing.
- The round 2 game fills the window, with the points box always in view. Its rule now says which Krillion game counts.
- On phones, name suggestions open above the box, away from the keyboard.
- Leaving a duel takes two presses.

### Fixed

- A picked tile in Four by Four was hard to read under the pointer or finger.
- Names in Cyrillic, Japanese and other wide scripts ran off the page.
- A press on the next-round button could be lost when a rival's update arrived.
- Sharing a result could invite people to a duel that was already full.
- Screen readers now hear the result of a round.

## v1.2.0 - 2026-12-16

### Changed

- Every round is played inside Gauntle. Round 1 uses the day's Wordle answer on Gauntle's own board, and round 2 shows the day's Noillirk or Krillion Daily from Crowdict in the page.
- Every round is open as soon as the card changes at midnight. Nothing waits for New York any more.
- You enter your round 2 points as a number.

### Removed

- Pasting results from the Wordle, Krillion and Noillirk sites.

## v1.1.0 - 2026-12-16

### Added

- Round 1 is the real daily Wordle, and round 2 the real daily Krillion or Noillirk. You play on the official site and paste the result, which must carry today's puzzle number.
- Rounds 3 to 5 can be played first while the day's Krillion has not opened yet.

### Changed

- A new card starts at midnight where you are, not at 00:00 UTC, to match Wordle.
- The first two rounds no longer count towards total time.

### Removed

- Five Letters, Rare Catch and Crowd Pleaser, with their word and answer lists.

## v1.0.0 - 2026-12-16

### Added

- Daily five-round gauntlet, the same for every player, with 365 days baked in.
- Fifteen round types: Five Letters, Rare Catch, Crowd Pleaser, Champion, Silhouette, Crafting Grid, Screenshot, Split Second, Episode Still, Cast List, Pin Drop, Borders, Four by Four, Equation and In Order.
- One-on-one duels by link, with live progress, hidden scores and a running series.
- Copyable result text.
