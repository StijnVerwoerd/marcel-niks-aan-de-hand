# Marcel — Niks aan de hand!

[**Speel in de browser**](https://stijnverwoerd.github.io/marcel-niks-aan-de-hand/) · [Marcels 3D-model](https://stijnverwoerd.github.io/marcel3d-cartoon/)

![Marcel in de woestijn](docs/beelden/poster.jpg)

Een ommetje voor oom Marcel. Via de Spaanse woestijn, de Canadese Rockies en de Sierra Nevada naar de Indonesiër.

1. **Niks aan de hand.** Neem de schans in Tabernas. Als de auto over de kop slaat: even repareren en gáán.
2. **Iets dichterbij.** Fotografeer de beer, berggeit en eland. Gebruik de drone als de dieren wegrennen. Bewaar je foto's aan het eind van het hoofdstuk.
3. **Operatie Berggeit.** Breek met de schokgolf van je wandelrobot door de rotsen en bereik het uitzichtpunt.

![De terreinwagen, Marcels eerste wildfoto en de raketten van de mech](docs/beelden/op-pad.webp)

## Spelen

Open de link op een computer of telefoon in een browser met WebGL 2. Alle hoofdstukken zijn direct bereikbaar. Het spel bewaart lokaal welk hoofdstuk je speelt en of het geluid en de stuurhulp aanstaan.

Op een **telefoon** stuur je links met de duimstick. Houd hem omhoog om te bewegen. Veeg over het landschap om rond te kijken en dubbeltik om de camera te centreren. Met rechts bedien je de actieknoppen. Je kunt je telefoon ook draaien.

Met **stuurhulp** volg je het pad als je rechtdoor gaat en rem je automatisch af bij de dieren. Zet de hulp in het pauzemenu uit als je zelf alle bochten wilt nemen.

Tik in het hoofdmenu op Marcels gezicht om zijn vijf favoriete uitspraken te horen. Met de pijltjestoetsen of de controller kun je zijn gezicht ook selecteren. Ga tijdens de wandeling even stilstaan en houd **Genieten** vast: de camera draait om Marcel heen en hij zwaait naar je.

| Actie | Toetsenbord / muis | PlayStation-controller op de computer |
|---|---|---|
| Bewegen en sturen | WASD of pijltjes | Linkerstick |
| Gas / remmen en achteruit | W / S | R2 / L2 |
| Rondkijken | Slepen | Rechterstick |
| Camera centreren | V of dubbelklik | R3 |
| Springen / stijgen | Spatie | Kruis |
| Extra snelheid | Shift | Vierkant |
| Herstellen / foto maken | E | Driehoek |
| Drone starten / terug | F | Cirkel |
| Dalen met drone | C | L2 |
| Schokgolf | X | R1 |
| Genieten in slow motion | Q | L1 |
| Terug naar het pad | R | L3 |
| Pauze | Esc of P | Options |

## Lokaal draaien

`docs/` is de volledige, zelfstandige GitHub Pages-site. Start vanuit de projectmap met `python3 -m http.server 4818 --directory docs` en open <http://localhost:4818/>. Er zijn geen externe diensten of API-sleutels nodig.

Gebruik voor wijzigingen aan `src/` Node.js 22: `npm ci` en daarna `npm run build`. De HTML, CSS en illustraties staan rechtstreeks in `docs/`. De spelversie van Marcel staat in `docs/marcel.glb`. Om hem opnieuw te vereenvoudigen: `npm run model -- /pad/naar/marcel3d-cartoon-web.glb`. De gewrichten voor de animaties worden in `src/marcel.js` aan het model toegevoegd.

Gemaakt met Three.js, het [cartoonmodel van Marcel](https://github.com/StijnVerwoerd/marcel3d-cartoon) en eigen illustraties en geluidseffecten. Zie [licenties](docs/licenties.txt) voor de bibliotheken en lettertypen.

De zes korte Nederlandse uitroepen in `docs/stem/` zijn gesynthetiseerd met [Piper, stem Pim](https://huggingface.co/rhasspy/piper-voices/blob/main/nl/nl_NL/pim/medium/MODEL_CARD) (CC0-stemgegevens). Ze spelen lokaal af.
