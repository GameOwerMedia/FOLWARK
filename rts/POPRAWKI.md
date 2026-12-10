# Poprawki logiki i stawek

Dotyczy gry w `rts/`. Zapis pozostaje w wersji 8. Starsze zapisy bez `hungryDays` nadal sie wczytuja.

## Bledy

- Wolna prasa i tak drukowala klamstwo. Ujawnienie pustej miski, przymus i pokaz sily trafialy do biuletynu w wersji cenzora takze wtedy, gdy cenzura byla wylaczona. Teraz biuletyn powtarza kronike, chyba ze rada zaplacila za cenzure.
- Codzienne "wydano racje" wypychalo z biuletynu smierci i wyroki. Zwykla udana racja nie jest juz komunikatem. Brak racji jest: kronika mowi prawde, cenzura twierdzi, ze nikt nie glodowal.
- Wyrok dnia 11 byl przetlumaczony i opisany w interfejsie, ale gra go nie zapisywala. Po przetrwaniu kryzysu kronika dostaje jedna z dwoch ocen uczciwosci. Cenzura zastępuje ja zdaniem o zwyciestwie bez strat.
- Przywileje rady zmienialy tylko powolna krzywde i wielkosc przekaski. Dzienna racja i tak dzielila zapas po rowno. Teraz gatunek przywodcy i psy jedza pierwsze, po 3 jednostki; pozostali dostaja 1, a przy niedoborze nie dostaja nic.
- "Nazwij ich sabotezystami" dodawalo strach i nic cialom. Dwie najbardziej zmeczone osoby spoza swin i psow traca zdrowie. Wolna prasa zapisuje rany. Cenzura mowi o pouczeniu.
- Ucieczka konczyla sie wpisem tylko w kronice. Biuletyn milczal. Zablokowana droga zostawiala mieszkanca na liscie uciekajacych: nie przyjmowal rozkazow i nie dochodzil do granicy. Teraz albo wychodzi i spada zaufanie, albo plot go zatrzymuje, wraca do rozkazow, a przyczyna glodu zostaje.
- Od dnia 14 rozdzial nazywal pierwsza wiosne "kolejnym rokiem". Kolejny rok zaczyna sie w dniu 29.
- Strajk, wichura i trzy dylematy przetrwania odpalaly sie tylko w pierwszym tygodniu, chociaz kalendarz idzie dalej. Wracaja w kazdym roku. Od drugiego roku wspolny stol, opieka i dodatkowe racje kosztuja wiecej.
- Ustroje po karcie wspolnoty prawie nic nie zmienialy. Federacja dawala zboze bez warunku. Rewolucja bez wlasnej karty ustawiala relacje tak, by sasiedzi mogli przystapic od razu.
- Ujemny albo nieliczbowy zapas (zapis, blad obliczen) jest sprowadzany do zera na koncu kroku, zamiast rozchodzic sie po gospodarce.

## Stawki

- Cztery dni bez pelnej racji koncza przetrwanie wynikiem Glod.
- Druga zima (dzien 35) konczy rade, jesli cieplo jest ponizej 40%, zyje mniej niz 8 mieszkancow albo zapas jedzenia nie wystarcza na cztery dni na osobe. Przygotowany folwark gra dalej i dostaje ostrzejszy dylemat.
- Rada obywatelska: misje -15%, przywileje szybciej buduja krzywde, strach opada szybciej.
- Dyrektoriat: +12% pracy, +8% glodu, strach trzyma sie dluzej, przywileje mniej bola politycznie.
- Komuna: -10% pracy, wolniejszy glod, krzywda maleje, przywileje sa politycznie drogie.
- Federacja dostarcza nadwyzke tylko przy zaufaniu co najmniej 40% i uczciwosci co najmniej 45%. Ponizej tego wplyw spada i sojusz sie rwie. Nierowne racje u siebie obnizaja wplyw u sojusznika.
- Propaganda i wplyw u nieprzylaczonych farm slabna z kazdym dniem (2 i 1). Misje trzeba powtarzac.
- Obalenie ludzkiej farmy bez wlasnej karty zostawia relacje ponizej progu przylaczenia.

## Sprawdzenie

`npm test` obejmuje `tests/stakes.test.ts`: prasa, racje, sabotaz, glod, druga zime, rozdzial, trzy ustroje, federacje, ucieczke oraz kilka dni bez ujemnych i nieliczbowych zapasow.
