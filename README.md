# Gauntle

A daily tournament. Two knights, five puzzles, one attempt. Beat the champion who holds the field today, or send a link and settle it one on one.

**Play:** https://craigrusselltiu.github.io/gauntle/

Version 2.0.0

![Gauntle](docs/img/card.png)

## How it works

1. The day's Wordle answer, on Gauntle's own board.
2. The day's Noillirk or Krillion Daily, from [Crowdict](https://crowdict.com), on a coin toss.
3. A video game round: a League of Legends champion, a Pokemon silhouette, a Minecraft recipe or a screenshot.
4. A song, starting from a tenth of a second.
5. A tiebreaker: a TV still, a film's cast, a street view, a country outline, word groups, an equation or a timeline.

After each round the knights clash. Both players' tries are shown side by side, the better result wins, and the loser has a piece of their shield smashed off. If you are level, the faster player wins. Most rounds takes the day. A new card starts at midnight where you are.

A different champion holds the field each day of the week, from Pip the Page on Monday to Queen Ysolde on Sunday. The computer plays them, and everyone meets the same one.

Round 2 runs inside the page, but Crowdict cannot pass the score on, so you enter the points it shows you in the box under the game.

To play a friend, open **Challenge a friend**, press **Throw down the gauntlet** and send the link. It works every day from then on and keeps the score. If they have not played yet, the clashes wait for you to watch later. Each player should stick to one browser, because that is where the seat in the duel is kept.

Press your name to choose your colours, pattern, emblem and helmet.

The full rules are in [SPEC.md](SPEC.md).

## Run it locally

Any static file server works:

```
npx serve docs
```

Add `?day=12` to open another day (localhost only).

## Put it on itch.io

1. Zip the contents of `docs`, so that `index.html` is at the top of the zip.
2. Make a new project on itch.io, set **Kind of project** to **HTML**, upload the zip and tick **This file will be played in the browser**.
3. Set the frame to 1060 by 900, and turn on **Enable scrollbars**, **Mobile friendly** and the **Fullscreen button**.

Duel links made on itch.io open the GitHub Pages site. Players on either one can duel each other. Someone who wants to stay on itch.io can paste the link into the duel box there.

## Change the puzzles

Sources are the text files in `tools/src`. The builder needs Node 20 or later and nothing installed.

```
node tools/build-days.mjs
```

This rewrites only days that have not started. `--all` rewrites every day, including ones people have played, so avoid it on a live site. `node tools/check.mjs` confirms that every picture and clip still loads; run it now and then, because they are hosted by other people.

The `tools/fetch-*.mjs` scripts refresh the data in `tools/cache`.

## The daily word

`.github/workflows/words.yml` runs `tools/fetch-words.mjs` every day and commits the next few answers. If it fails, GitHub emails the owner; there are about three days to fix it before round 1 has no word.

## Credits

Wordle belongs to The New York Times; Gauntle uses its daily answer on its own board. Noillirk and Krillion Daily are [Crowdict](https://crowdict.com)'s, shown in a frame. The other rounds are a fan-made tribute to Loldle, Pokedle, Minecraftle, Framed, Heardle, GeoGuessr, Worldle, Connections, Nerdle and Chronophoto-style timelines. Gauntle is not affiliated with any of these games.

- Song previews: Apple iTunes Search API. Songs belong to their artists and labels.
- TV stills: [TVmaze](https://www.tvmaze.com), CC BY-SA 4.0. Game screenshots: Steam store pages. Both belong to their owners.
- League of Legends data and icons: Riot Games' Data Dragon and Meraki Analytics. Gauntle isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
- Pokemon artwork: PokeAPI sprites. Pokemon is a trademark of Nintendo, Creatures and Game Freak.
- Minecraft textures and recipes: Mojang, through PrismarineJS minecraft-data. Not an official Minecraft product.
- Street views: Wikimedia Commons, credited to each photographer after the round.
- Map and outlines: [Natural Earth](https://www.naturalearthdata.com), public domain.
- [Leaflet](https://leafletjs.com) (BSD 2-Clause), [noble-secp256k1](https://github.com/paulmillr/noble-secp256k1) (MIT), [three.js](https://threejs.org) (MIT), [Grenze Gotisch](https://github.com/Omnibus-Type/Grenze-Gotisch) and [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans) (OFL).
- Shield emblems by Lorc, Delapouite and Caro Asercion from [game-icons.net](https://game-icons.net), CC BY 3.0, recoloured.
