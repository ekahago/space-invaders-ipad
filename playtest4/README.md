# Äventyrstest · v3.3.0

Separat prototyp för iPad och dator: https://ekahago.github.io/space-invaders-ipad/playtest4/

Originalets v3.2.4 och dess rekord behålls separat. Detta är ett test av nya spelregler, inte en ersättning för klassiska spelet.

## Att prova

- **Spanare (cyan):** snabbast, ett skott räcker, skjuter mot din position.
- **Pansar (lila):** långsammare, tre träffar krävs. Små staplar visar återstående pansar.
- **Anfallare (guld):** ett skott räcker. Visar ! i 0,75 sekunder före ett dyk mot dig. Högst två varnar eller dyker samtidigt. En dykande fiende ger 250 poäng, pansar 200, övriga 100, multiplicerat med vågen.
- **Väktaren:** boss på våg 5 och därefter var femte våg. Först riktade skott, sedan fem skott i solfjäder när halva energin återstår. Gula skottbanor visas i 0,9 sekunder innan avfyrning. Bossen håller position och låser siktet under varningen.
- **D:** dubbelkanon i 12 sekunder.
- **S:** skyddsbubbla i högst 15 sekunder, förbrukas av en träff.

Bonusarna växlar D/S efter var fjärde besegrad fiende och aktiveras när de fångas. Ny bonus återställer dess tid. Tider räknas under spel och mellan vågor, men står stilla vid paus. Förlorat liv tar bort dubbelkanonen. Bubblan tar träffen utan att ta bort dubbelkanonen.

24 fiender per normal våg ger kortare provomgångar. Vågmönstren är formation, sicksack, två flottor, överlevnad (högst 25 sekunder), boss. Efter bossen fortsätter nästa sektor. Start med tre liv, extraskepp vid 30 000 och därefter var 50 000 poäng, högst fem liv.

**Öva boss** börjar på våg 5 och avslutas när bossen besegras eller alla liv förloras. Träningspoäng ändrar inte rekordet. **Spela igen** upprepar träningen; **Nytt spel · våg 1** återgår till en vanlig omgång. Testets rekord sparas i `spaceShooterAdventureBest`; originalets nyckel läses eller ändras inte.

## Kontroller och tester

iPad: håll vänster/höger och Skjut samtidigt. Dator: pilar eller A/D, mellanslag, P/Esc för paus. Fokusförlust pausar spelet. Pinchspärr gäller bara spelplan och kontroller.

```sh
python3 -m http.server 8000
node tests/game.test.cjs
python3 scripts/release.py --check
node playtest4/tests/game.test.cjs
python3 playtest4/scripts/release.py --check
# Kräver Playwright och installerade Chromium/WebKit-motorer:
node playtest4/tests/browser.cjs
```

Lokalt: http://localhost:8000/playtest4/. Ny version stämplas med `python3 playtest4/scripts/release.py --bump` efter sista ändringen. Testets versionsfil, HTML och resurser publiceras tillsammans.

Automatiska speltester täcker roller, pansar, dykvarning, båda bonusar, kollisioner, bossfaser, träning/rekord, vågövergång, extraskepp, touch, paus och 60/120 Hz. Webbläsartester kör i surfplatta liggande/stående, mobil och datorstorlek. Verklig iPad-provspelning återstår till Hasse.
