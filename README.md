# Ford Mondeo Mk4 Trend 2.0 TDCi, rocznik 2008

[Otwórz model w galerii](https://lab.cichocki.co.uk/ford-mondeo-mk4/?lang=pl)

Pięciodrzwiowy liftback przed liftingiem, lakier Sea Grey Metallic, silnik 140 KM, sześciobiegowa skrzynia ręczna. Odwzorowanie polskiego auta flotowego. Wersja wyposażenia, opony 215/55 R16, wzór kołpaków, radio 6000CD, fotele materiałowe, układ 2+2 z podłokietnikiem i mocowanie przegrody są doborem do rekonstrukcji. Model ma numer WE 5092T. Wyróżnik WE oznacza Warszawę-Mokotów. Nie potwierdzono konkretnej daty wydania takiej serii ani polskiej homologacji N1 tej konfiguracji.

## Budowanie i uruchamianie

Wymagany jest Node.js z npm. Sprawdzono na Node 24 i Chromium z WebGL 2. Przygotowanie jednoplikowego podglądu z lokalnych modułów Three.js

```sh
npm ci && npm run build
```

Otwórz wygenerowany Mondeo-2008.html w przeglądarce. Działa bez połączenia z siecią. index.html jest szablonem do kompilacji. Testy i eksport wymagają Chromium. Zmienna CHROME może wskazywać już zainstalowany program. Bez niej Playwright używa swojej przeglądarki.

```sh
npx playwright install chromium && npm test && node export.mjs Mondeo-2008.glb
```

Test zapisuje zrzuty do shots. Inny katalog można wskazać poleceniem `node test.mjs work/views`. Przetestowano obsługę dotyku i rozmiary ekranów w emulacji. Na starszym telefonie wydajność zależy od GPU. Plik GLB przechowuje statyczny model z materiałami. Obsługę świateł, kamer i otoczenia zapewnia plik HTML.

## Obsługa

- Przeciągnięcie obraca widok. W środku rozglądasz się z wybranego miejsca. Kółko myszy lub gest dwoma palcami zmienia zbliżenie.
- 13 kamer obejmuje m.in. reflektor, widoki kierowcy i pasażera, konsolę środkową, [zbliżenie zegarów](https://lab.cichocki.co.uk/ford-mondeo-mk4/?lang=pl&view=gauges), kratkę i bagażnik. Klawisze 1–9 i 0 wybierają pierwsze dziesięć ujęć. Plus i minus zmieniają zbliżenie. Escape zamyka panel, a poza panelem wraca do widoku z przodu.
- Klapa (T) otwiera lub zamyka cały tył wraz z szybą. Ładunek (C) przełącza zestaw z teczką i pudłem segregatorów. Zmiana kamery zachowuje stan klapy. Widok bagażnika automatycznie ją otwiera.
- Panel świateł daje dostęp do trybów reflektorów (L), kierunkowskazów, awaryjnych (H), przeciwmgielnych (F), stopu (B) i cofania. Tryb dzienny jest symulacją oświetlenia w tym egzemplarzu.
- Scena pozwala wybrać porę dnia (N), pogodę, natężenie deszczu, wycieraczki (W), materiał diagnostyczny i eksport GLB. Automatyczna pora dnia jest przybliżeniem na podstawie położenia słońca w Warszawie. „Kopiuj link” zapisuje wybraną kamerę i ustawienia, bez ręcznej korekty obrotu i zoomu.
- Zestaw wskaźników i radio 6000 CD pokazują bieżącą godzinę w Warszawie. Temperatura na wyświetlaczu zależy od symulowanej pogody, np. −2°C przy śniegu i 5°C w deszczu. Śnieżynka świeci na pomarańczowo przy temperaturze 0–4°C, a na czerwono poniżej zera. Na tarczach widać także aktywne kontrolki oświetlenia.
- Gotowe sceny to [Dostawa](https://lab.cichocki.co.uk/ford-mondeo-mk4/?lang=pl&preset=delivery), [Powrót nocą](https://lab.cichocki.co.uk/ford-mondeo-mk4/?lang=pl&preset=return) i [Pierwszy śnieg](https://lab.cichocki.co.uk/ford-mondeo-mk4/?lang=pl&preset=winter).

## Publikacja i testy

Repozytorium zawiera źródła modelu, pomiary i testy. Workflow Mondeo uruchamia kompilację oraz testy przeglądarkowe dla każdego PR. Można też uruchomić go ręcznie w GitHub Actions.

Wdrożenie jest osobnym krokiem. Po scaleniu zmian zbuduj `Mondeo-2008.html` z czystej gałęzi `main`. Pole `generator` w HTML zawiera pierwsze 12 znaków identyfikatora commita. Do [vps-playground](https://github.com/cichockimc/vps-playground) trafia tylko wynik kompilacji pod ścieżką `site/ford-mondeo-mk4/index.html`. Publikacją na serwerze zajmuje się workflow galerii.

Początkowa wersja po wydzieleniu odpowiada [etapowi A w PR #85](https://github.com/cichockimc/vps-playground/pull/85). Zachowano historię modelu sprzed przeniesienia do galerii. W katalogu `work` są również archiwalne pomiary wcześniejszych wersji.

Parametr `debug=1` udostępnia w konsoli obiekt `window.mondeo`. Żeby sprawdzić opublikowaną wersję, uruchom poniższy test.

```sh
LIVE_URL=https://lab.cichocki.co.uk/ford-mondeo-mk4/ node test.mjs shots --quick
```

## Geometria

Współrzędne w metrach. Oś X biegnie w kierunku przodu, Y pionowo do góry, Z w prawo pojazdu. Początek układu jest w połowie odległości między osiami na poziomie jezdni. Zmiany profilu i przekrojów należy wprowadzać w exterior.js. W pliku wheels.js są koła, kołpaki i znaki tablicy. W interior.js znajduje się kabina wraz z przegrodą. Główna scena znajduje się w viewer.mjs. Wymiary weryfikuje się na poszyciu Body, oponach i lusterkach. Zewnętrzny obrys z oprawką tablicy i anteną jest większy.

## Kontrola kształtu

Narzędzie [car-model-toolkit](https://github.com/cichockimc/car-model-toolkit) musi być dostępne lokalnie wraz z CLI i zależnościami Node. Wskaż jego katalog przez CMT_ROOT oraz w razie potrzeby ścieżki do cmt i przeglądarki przez CMT i CHROME. Wymagane są Bash i ImageMagick. Skrypt domyślnie szuka pakietu w work/toolkit. Nazwa wyniku powinna być nowa, by zachować pomiary serii początkowej i końcowej.

```sh
bash work/inspect.sh Mondeo-2008.glb kolejna
```

Katalog work zawiera niezależnie skalibrowane kamery, ręczne obrysy wzorcowe, maski, dwa zestawy wyników i surową wersję pierwszej bryły. Pierwszy eksport korzystał z ówczesnych kół. Samo wywołanie --initial z aktualnym kodem daje uproszczoną bryłę bieżącą, nie historyczną. Test wizualny opieraj na dołączonych maskach i kamerach z niezmienionym kadrem. IoU mierzy pokrycie sylwetek, nie dokładność wyposażenia. Wartości progów kontrolują spójność generowanej geometrii, nie są tolerancjami produkcyjnymi Forda.

Zdjęć źródłowych nie ma w kodzie. Do odtworzenia nakładek skrypt rozpoznaje work/side.jpg (768 × 576), work/back.jpg (1200 × 962) i work/oblique.jpg (768 × 576). Porównanie w Mondeo-porownanie.html zawiera gotowe nakładki, ujęcia z obu etapów, tabelę i galerię. Skrypt work/report.mjs jest zapisem sposobu budowania tego raportu z pełnego zestawu renderów i zrzutów, które nie są częścią paczki źródłowej.

## Materiały odniesienia

- [Ford Mondeo, katalog na rok 2008, tabela wymiarów](https://xr793.com/wp-content/uploads/2022/09/2008-Ford-Mondeo-UK.pdf#page=28)
- [Norfolk Cars, profil i tył pod kątem, Mondeo Zetec 2009](https://www.norfolkcars.co.uk/vehicle-details/used-ford-mondeo-zetec-tdci-140-for-sale-in-norfolk-u235/)
- [MotorGiga, Mondeo 2008, tył](https://motorgiga.com/ford/mondeo/fotos/fotos-ford-mondeo-dos-volumenes-2008/167913)
- [Mark Hopkins Car Sales, przód sprzed liftingu](https://www.markhopkinscarsales.co.uk/used-ford-mondeo-eastleigh-hampshire-6418468)
- [Ford, lampa halogenowa 2007–2014, proporcje odbłyśników i kierunkowskazu](https://shop.ford.co.uk/products/ford-mondeo-o-s-head-light-lamp-halogen-projector-unit)
- [Kołpak 16 cali 7S71-1130-BF](https://shop.ford.de/products/mk4-16-radzierblende-radkappe-silber-einzeln-2007-2014)
- [Travall, kształt przegrody do liftbacka](https://travall.co.uk/products/ford-mondeo-dog-guard-2007-2010)
- [Konsola i kierownica](https://www.njuskalo.hr/auti/ford-mondeo-karavan-1.6-oglas-36370795), [zestaw wskaźników](https://www.fordclubserbia.org/forum/viewtopic.php?t=28922)
- [Kontrolki zestawu wskaźników, instrukcja Mondeo 2008, s. 79–80](https://www.manuals.co.uk/ford/mondeo-2008/manual?p=79)
- [Panel dwustrefowy z 2008 roku, 7S7T-18C612-AF](https://www.ebay.com/itm/175616861419), [nawiewy i kształt deski](https://www.stock-center.gr/sites/default/files/styles/car_gallery/public/car/2022-10/20221025_180230.jpg?itok=pLduN3WM)
- [Tablice z okresu produkcji, wymiary znaków i układ numeru WE 5092T, rys. 5, 6 i 12](https://eli.gov.pl/api/acts/DU/2007/1322/text/I/D20071322.pdf#page=48)
- [Polskie tablice, cyfry 5, 0 i 2](https://olavsplates.com/foto_p/pl_zswg502_close.jpg), [detal](https://olavsplates.com/foto_p/pl_so8074h_close.jpg), [krój cyfr i liter](https://olavsplates.com/foto_p/pl_pp97786_close.jpg)

Rozmieszczenie funkcji w kloszach, lusterka, bieżnik, odcień lakieru i szczegóły wyposażenia są przybliżone. Litery na klapie to model przestrzenny, odtworzony bez fabrycznego rysunku oznaczeń. Panel klimatyzacji i nawiewy są statyczne. Prędkościomierz i obrotomierz pozostają w pozycji postojowej. Nie modelowano silnika, mechanizmów otwierania drzwi ani zawieszenia. Siatka jest przeznaczona do wizualizacji i składa się z osobnych powierzchni.
