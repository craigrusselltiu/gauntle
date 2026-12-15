// Finds 360-degree street panoramas on Wikimedia Commons near a list of places.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const places = `Paris 48.8566 2.3522|London 51.5074 -0.1278|New York 40.7580 -73.9855|Tokyo 35.6762 139.6503|Reykjavik 64.1466 -21.9426|Rio de Janeiro -22.97 -43.19|Nairobi -1.2921 36.8219|Cape Town -33.9249 18.4241|Sydney -33.8688 151.2093|Melbourne -37.8136 144.9631|Auckland -36.8485 174.7633|Wellington -41.2866 174.7756|Singapore 1.3521 103.8198|Bangkok 13.7563 100.5018|Hanoi 21.0285 105.8542|Ho Chi Minh City 10.8231 106.6297|Jakarta -6.2088 106.8456|Bali -8.65 115.2167|Manila 14.5995 120.9842|Seoul 37.5665 126.9780|Beijing 39.9042 116.4074|Hong Kong 22.3193 114.1694|Taipei 25.0330 121.5654|Delhi 28.6139 77.2090|Mumbai 19.0760 72.8777|Kathmandu 27.7172 85.3240|Colombo 6.9271 79.8612|Dhaka 23.8103 90.4125|Dubai 25.2048 55.2708|Istanbul 41.0082 28.9784|Cairo 30.0444 31.2357|Jerusalem 31.7683 35.2137|Amman 31.9454 35.9284|Tbilisi 41.7151 44.8271|Moscow 55.7558 37.6173|Kyiv 50.4501 30.5234|Warsaw 52.2297 21.0122|Prague 50.0755 14.4378|Vienna 48.2082 16.3738|Budapest 47.4979 19.0402|Rome 41.9028 12.4964|Venice 45.4408 12.3155|Athens 37.9838 23.7275|Barcelona 41.3851 2.1734|Madrid 40.4168 -3.7038|Lisbon 38.7223 -9.1393|Dublin 53.3498 -6.2603|Edinburgh 55.9533 -3.1883|Amsterdam 52.3676 4.9041|Brussels 50.8503 4.3517|Berlin 52.5200 13.4050|Copenhagen 55.6761 12.5683|Stockholm 59.3293 18.0686|Oslo 59.9139 10.7522|Helsinki 60.1699 24.9384|Tallinn 59.4370 24.7536|Riga 56.9496 24.1052|Vilnius 54.6872 25.2797|Zurich 47.3769 8.5417|San Francisco 37.7749 -122.4194|Los Angeles 34.0522 -118.2437|Seattle 47.6062 -122.3321|Vancouver 49.2827 -123.1207|Toronto 43.6532 -79.3832|Montreal 45.5017 -73.5673|Chicago 41.8781 -87.6298|Miami 25.7617 -80.1918|New Orleans 29.9511 -90.0715|Las Vegas 36.1699 -115.1398|Denver 39.7392 -104.9903|Honolulu 21.3069 -157.8583|Anchorage 61.2181 -149.9003|Mexico City 19.4326 -99.1332|Havana 23.1136 -82.3666|Guatemala City 14.6349 -90.5069|San Jose CR 9.9281 -84.0907|Panama City 8.9824 -79.5199|Bogota 4.7110 -74.0721|Quito -0.1807 -78.4678|Lima -12.0464 -77.0428|Cusco -13.5320 -71.9675|La Paz -16.4897 -68.1193|Santiago -33.4489 -70.6693|Buenos Aires -34.6037 -58.3816|Montevideo -34.9011 -56.1645|Sao Paulo -23.5505 -46.6333|Brasilia -15.7975 -47.8919|Accra 5.6037 -0.1870|Lagos 6.5244 3.3792|Dakar 14.7167 -17.4677|Marrakesh 31.6295 -7.9811|Tunis 36.8065 10.1815|Addis Ababa 9.0300 38.7400|Kampala 0.3476 32.5825|Dar es Salaam -6.7924 39.2083|Zanzibar -6.1659 39.2026|Johannesburg -26.2041 28.0473|Windhoek -22.5609 17.0658|Antananarivo -18.8792 47.5079|Tashkent 41.2995 69.2401|Almaty 43.2220 76.8512|Ulaanbaatar 47.8864 106.9057|Yerevan 40.1792 44.4991|Belgrade 44.7866 20.4489|Sarajevo 43.8563 18.4131|Dubrovnik 42.6507 18.0944|Bucharest 44.4268 26.1025|Sofia 42.6977 23.3219|Nuuk 64.1814 -51.6941|Perth -31.9523 115.8613|Darwin -12.4634 130.8456|Hobart -42.8821 147.3272|Queenstown -45.0312 168.6626|Kuala Lumpur 3.1390 101.6869|Phnom Penh 11.5564 104.9282|Sapporo 43.0618 141.3545|Okinawa 26.2124 127.6809|Salt Lake City 40.7608 -111.8910|Houston 29.7604 -95.3698|Tromso 69.6492 18.9553|Malta 35.8989 14.5146|Porto 41.1579 -8.6291`.split("|")
  .map((p) => { const m = p.match(/^(.*) (\S+) (\S+)$/); return [m[1], +m[2], +m[3]]; });
const OUT = "tools/cache/geo.json";
const geo = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
for (const [name, lat, lng] of places) {
  if (geo[name]) continue;
  const q = new URLSearchParams({ action: "query", format: "json", generator: "search", gsrnamespace: 6, gsrlimit: 40, gsrsort: "random",
    gsrsearch: `incategory:"360° panoramas" nearcoord:25km,${lat},${lng}`, prop: "imageinfo|coordinates", iiprop: "size|url|extmetadata", iiextmetadatafilter: "LicenseShortName|Artist", iiurlwidth: 1280, colimit: 50 });
  let j;
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`https://commons.wikimedia.org/w/api.php?${q}`, { headers: { "user-agent": "daily-puzzle-build/1.0" } });
    if (r.ok) { j = await r.json(); break; }
    await new Promise((ok) => setTimeout(ok, 10000));
  }
  geo[name] = Object.values(j?.query?.pages || {}).flatMap((p) => {
    const i = p.imageinfo?.[0], c = p.coordinates?.[0];
    if (!i || !c || Math.abs(i.width / i.height - 2) > 0.02 || i.width < 3840 || !i.thumburl) return [];
    return [{ title: p.title, lat: c.lat, lng: c.lon, w: i.width, thumb: i.thumburl.split("?")[0], page: i.descriptionurl, by: i.extmetadata.Artist?.value.replace(/<[^>]+>/g, "").trim().slice(0, 60), lic: i.extmetadata.LicenseShortName?.value }];
  });
  console.log(name, geo[name].length);
  writeFileSync(OUT, JSON.stringify(geo, null, 1));
  await new Promise((ok) => setTimeout(ok, 1200));
}
