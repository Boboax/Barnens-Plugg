/* ============================================================
   Bossen räknade fel (dec 2026).

   Efter ett pass finns det annars inget att berätta: "9 av 11 rätt". Här
   berättar världens boss om något som gick på tok, med just det moment
   barnet nyss övade. Barnet får klura ut vad som är fel och kan ta med
   frågan till middagen. Föräldern ser samma fråga i Översikt.

   Regler: felen är vanliga ÄKTA missuppfattningar, det är alltid BOSSEN som
   gör dem (aldrig "du"), och facit förklarar varför. Inget bokförs, inget
   belönas. Att förklara någon annans fel är bra övning, men det är en lek
   och aldrig ett förhör. Testet räknar efter att påståendet är fel och att
   facit stämmer.
   ============================================================ */

export interface BossBlunder {
  /** Bossen berättar, i jag-form. */
  said: string
  /** Frågan att klura på, och att ta med hem. */
  ask: string
  answer: string
}

type Row = readonly [said: string, ask: string, answer: string]

/** Två per moment, så att samma fråga inte kommer dag efter dag. */
export const BOSS_BLUNDERS: Record<string, readonly [Row, Row]> = {
  // ---- Urtalens dal: Växlartrollet ----
  'antal-0-10': [
    ['Jag räknade mina tår: ett, två, tre, fyra, sex! Jag har sex tår på foten!', 'Vilket tal glömde trollet?', 'Fem! Det heter ett, två, tre, fyra, fem. Trollet har fem tår.'],
    ['Jag har tre stora stenar. Farmor har fem små. Jag har flest, för mina är störst!', 'Vem har flest stenar?', 'Farmor! Fem är fler än tre. Det gör inget att stenarna är små.'],
  ],
  'talrad-0-20': [
    ['Jag räknade trappan: tio, elva, tretton. Sen ramlade jag.', 'Vilket trappsteg glömde trollet?', 'Tolv! Efter elva kommer tolv, och sedan tretton.'],
    ['Jag skulle räkna baklänges till raketen: tre, två, ett, två, tre! Den åkte aldrig.', 'Vad kommer efter ett när man räknar baklänges?', 'Noll! Tre, två, ett, noll.'],
  ],
  'dela-upp-tal': [
    ['Jag hade fem kottar. Två i ena handen och två i den andra. Nu är alla framme!', 'Hur många kottar gömmer sig än?', 'En! Två och två är fyra. Det fattas en till fem.'],
    ['Jag delade sju bullar: fyra till mig och fyra till farmor. Nu är hon arg på bagaren.', 'Kan man dela sju bullar så?', 'Nej! Fyra och fyra är åtta. Sju kan bli fyra och tre.'],
  ],
  'talrad-0-100': [
    ['Jag räknade till trettio: tjugoåtta, tjugonio, tjugotio! Klar!', 'Vad heter talet efter tjugonio?', 'Trettio! Efter nio börjar ett nytt tiotal.'],
    ['Jag är femtiotvå år. Förra året var jag femtiotre.', 'Hur gammal var trollet förra året?', 'Femtioett! Talet före femtiotvå är femtioett.'],
  ],
  'talkamrater-10': [
    ['Jag har sju fingrar uppe, så två är nere. Jag har räknat jättenoga.', 'Hur många fingrar är nere?', 'Tre! 7 + 3 = 10. Sju och tre är tiokamrater.'],
    ['Min bro har tio plankor. Fyra är trasiga, så fem är hela.', 'Hur många plankor är hela?', 'Sex! 4 + 6 = 10.'],
  ],
  'addition-0-10': [
    ['Jag hade 4 stenar och fick 3 till. Jag räknade från fyran: fyra, fem, sex. Sex stenar!', 'Vad gjorde trollet för fel?', 'Det räknade fyran en gång till. Man börjar på nästa: fem, sex, sju. 4 + 3 = 7.'],
    ['Jag räknade 5 + 0 = 0. Nollan åt upp allt.', 'Vad blir det egentligen?', '5 + 0 = 5. Man lägger till noll, alltså ingenting. Femman är kvar.'],
  ],
  'subtraktion-0-10': [
    ['Jag hade 8 bullar och åt upp 3. Då räknade jag: åtta, sju, sex. Sex kvar!', 'Vad gjorde trollet för fel?', 'Det räknade med åttan. Tre steg ner från åtta är sju, sex, fem. 8 − 3 = 5.'],
    ['Jag räknade 6 − 6 = 6. Det är ju samma tal!', 'Hur många blir kvar?', '6 − 6 = 0. Tar man bort alla finns det inga kvar.'],
  ],
  'add-sub-0-10': [
    ['Det stod 7 − 2. Jag tittade inte på tecknet och ropade nio!', 'Vad missade trollet?', 'Minustecknet. Det plussade i stället. 7 − 2 = 5.'],
    ['Jag vet att 3 + 5 = 8. Så då måste jag räkna 5 + 3 från början, det är ju en helt annan uppgift!', 'Måste trollet räkna om?', 'Nej! Det blir lika mycket åt båda hållen. 5 + 3 = 8.'],
  ],
  'addition-0-20': [
    ['Jag räknade 8 + 5 = 12. Mina fingrar tog slut mitt i.', 'Hur kan trollet räkna via tio?', 'Ta två av femman, då blir åttan tio. Tre är kvar. 8 + 5 = 13.'],
    ['Jag räknade 9 + 9 = 81. Det var visst en annan sorts tecken.', 'Vad blandade trollet ihop?', 'Plus och gånger. Nio plus nio är dubbelt nio. 9 + 9 = 18.'],
  ],
  'subtraktion-0-20': [
    ['Jag räknade 13 − 5 = 12. Tre minus fem går inte, så jag vände på dem!', 'Vad gjorde trollet för fel?', 'Det räknade fem minus tre. Gå ner till tio först: tre bort, sedan två till. 13 − 5 = 8.'],
    ['Jag räknade 15 − 5 = 1. Femman försvann ju, då är ettan kvar!', 'Vad är ettan värd i 15?', 'Ettan är ett tiotal, alltså tio. 15 − 5 = 10.'],
  ],
  'add-sub-0-20': [
    ['Jag hade 12 mynt och tappade 4. Så jag räknade 12 + 4. Nu letar jag efter 16 mynt.', 'Borde det bli fler eller färre?', 'Färre! Tappar man något tar man bort. 12 − 4 = 8.'],
    ['Jag räknade 7 + 6 = 12, för sju och sju är fjorton och så tog jag bort två.', 'Hur mycket skulle trollet ta bort från 14?', 'Bara ett! Sex är ett mindre än sju. 7 + 6 = 13.'],
  ],
  'tiotalsovergang-20': [
    ['Jag räknade 9 + 4 = 14. Först gjorde jag nian till tio, sedan la jag på hela fyran.', 'Vad glömde trollet?', 'Att en av fyran redan var använd. Bara tre är kvar. 9 + 4 = 13.'],
    ['Jag räknade 14 − 6 = 10. Jag gick ner till tio, och där var det så mysigt.', 'Hur mycket till ska bort?', 'Fyra togs bort till tio, två är kvar att ta. 14 − 6 = 8.'],
  ],
  'positionssystem-100': [
    ['Jag har 41 stenar och farmor har 14. Det är samma siffror, så vi har lika många!', 'Har de lika många?', 'Nej! I 41 är fyran fyra tiotal, alltså 40. I 14 är fyran bara fyra ental. Trollet har fler.'],
    ['Tretton skrev jag som 103. Först tio, sedan tre!', 'Hur skrivs tretton?', '13. Ettan visar redan ett tiotal, så nollan ska inte med.'],
  ],
  'add-sub-0-100': [
    ['Jag räknade 30 + 5 = 80. Tre och fem är ju åtta!', 'Vad gjorde trollet för fel?', 'Femman är ental, inte tiotal. 30 + 5 = 35.'],
    ['Jag hade 60 kottar och gav bort 20. Kvar: 4 kottar. Fast högen ser rätt stor ut.', 'Hur många kottar är kvar?', 'Sex tiotal minus två tiotal är fyra tiotal. 60 − 20 = 40.'],
  ],
  'vaxling-0-100': [
    ['Jag räknade 42 − 9 = 47. Nu har jag FLER kottar än innan jag gav bort några!', 'Vad gjorde trollet för fel?', 'Det räknade nio minus två. Man måste växla ett tiotal till tio ental först. 42 − 9 = 33.'],
    ['Jag räknade 28 + 7 = 215. Två, och sen femton. Det blev en väldigt lång hylla.', 'Vad glömde trollet?', 'Att växla. Femton ental är ett tiotal och fem ental. 28 + 7 = 35.'],
  ],
  'add-sub-0-1000': [
    ['Jag räknade 300 − 1 = 200. En hundring försvann, bara så där.', 'Vad blir det egentligen?', 'Bara ett ental ska bort. 300 − 1 = 299.'],
    ['Jag räknade 503 − 498 och ställde upp hela natten. Farmor sa svaret innan jag hittat pennan.', 'Hur gjorde farmor?', 'Hon räknade uppåt: två steg till 500 och tre till 503. 503 − 498 = 5.'],
  ],
  'stora-tal': [
    ['Jag skrev tvåtusen fem så här: 20005. Tvåtusen, och så fem!', 'Hur skrivs tvåtusen fem?', '2 005. Två tusental, inga hundratal, inga tiotal och fem ental.'],
    ['999 är större än 1 000. Det är ju nior överallt!', 'Vilket tal är störst?', '1 000. Det är ett mer än 999. Ett tusental slår nio hundratal.'],
  ],
  'negativa-tal': [
    ['Det var −3 grader i går och −8 i dag. Åtta är mer, så jag tog av mig mössan. Dumt.', 'När var det kallast?', 'I dag. −8 ligger längre under nollan än −3, så det är kallare.'],
    ['Det var 2 grader och blev 5 grader kallare. Då är det noll grader, för sen tar det slut!', 'Hur kallt blev det?', '−3 grader. Två steg ner till noll och tre steg till. 2 − 5 = −3.'],
  ],
  'rimlighet': [
    ['Min säng är 2 centimeter lång. Jag mätte själv!', 'Hur lång kan en säng vara?', 'Ungefär 2 meter. Två centimeter är som en nagel.'],
    ['Jag räknade 19 + 21 = 400. Det kändes mycket, men jag litade på mig själv.', 'Hur kan man se att det är fel utan att räkna?', 'Båda talen är nära 20, så svaret ska vara nära 40. 19 + 21 = 40.'],
  ],
  'kontroll-motsatt': [
    ['Jag räknade 54 − 18 = 46. Jag kontrollerade genom att räkna likadant en gång till. Samma svar!', 'Hur kan trollet kontrollera bättre?', 'Räkna baklänges med plus: 46 + 18 är 64, inte 54. Rätt är 54 − 18 = 36.'],
    ['Jag räknade 25 + 17 = 42 och kontrollerade med 42 + 17. Det blev 59. Nu vet jag ingenting.', 'Vilken räkning skulle trollet ha gjort?', 'Motsatsen till plus är minus. 42 − 17 = 25, så svaret var rätt!'],
  ],
  'overslagsrakning': [
    ['Jag skulle köpa en mössa för 198 kronor och en vante för 49. Jag tog med 200. Det räckte nästan!', 'Ungefär hur mycket behövs?', 'Ungefär 200 + 50 = 250 kronor.'],
    ['Jag avrundade 47 till 40. Fyran står ju först!', 'Vilket tiotal ligger närmast 47?', '50. Det är tre steg till 50 men sju steg till 40.'],
  ],
  // ---- Mångfaldsskogen: Tabelldraken ----
  'mult-intro': [
    ['Jag har 3 påsar med 4 guldmynt i varje. Tre och fyra är sju. Fsss, det känns snålt.', 'Hur många mynt har draken?', 'Tre påsar med fyra i varje är 4 + 4 + 4. 3 · 4 = 12.'],
    ['Två drakar har fyra vingar. Alltså har fem drakar sju vingar!', 'Hur många vingar har fem drakar?', 'Varje drake har två vingar. 5 · 2 = 10.'],
  ],
  'div-intro': [
    ['Jag delade 12 guldmynt rättvist på 3 drakar: jag fick 10, de andra fick ett var.', 'Hur många ska var och en få?', 'Lika många! 12 / 3 = 4.'],
    ['Jag har 10 mynt och lägger 2 i varje påse. Då behöver jag två påsar!', 'Hur många påsar går det åt?', 'Fem. Man frågar hur många tvåor som ryms i tio. 10 / 2 = 5.'],
  ],
  'tabeller-alla': [
    ['Jag räknade 7 · 8 = 54. Jag var så säker att jag högg in det i sten.', 'Vad blir det egentligen?', '7 · 8 = 56. Man kan tänka 7 · 7 = 49 och lägga till en sjua.'],
    ['Jag räknade 6 · 0 = 6. Sex skatter, noll gånger. De finns väl kvar?', 'Hur många skatter blir det?', 'Noll grupper är ingenting. 6 · 0 = 0.'],
  ],
  'mult-div-samband': [
    ['Jag vet att 6 · 7 = 42. Men 42 / 7 har jag ingen aning om. Fsss!', 'Vilken hjälp har draken redan?', 'Samma tre tal hör ihop. 42 / 7 = 6.'],
    ['Jag räknade 24 / 6 = 18. Jag tog bort sex skatter, det är väl att dela?', 'Vad blandade draken ihop?', 'Minus och delat. Dela betyder lika stora högar. 24 / 6 = 4.'],
  ],
  'skriftlig-mult': [
    ['Jag räknade 3 · 24 = 612. Tre gånger två är sex, tre gånger fyra är tolv, och så satte jag ihop dem!', 'Vad gjorde draken för fel?', 'Tolv ental är ett tiotal och två ental, så man måste växla. 3 · 24 = 72.'],
    ['Jag räknade 4 · 32 = 38. Jag gångrade bara tvåan, trean orkade jag inte.', 'Vad glömde draken?', 'Tiotalen. 4 · 30 = 120 och 4 · 2 = 8, tillsammans 128.'],
  ],
  'kort-division': [
    ['Jag räknade 612 / 6 = 12. Sex i sex är ett, sex i tolv är två. Klar!', 'Vilken siffra saknas?', 'En nolla för tiotalen. Sex går inte i ettan. 612 / 6 = 102.'],
    ['Jag delade 17 fjäll på 5 ungar. De fick 3 var, och resten låtsades jag inte om.', 'Hur många fjäll blev över?', 'Två. 5 · 3 = 15, och 17 − 15 = 2.'],
  ],
  'mult-div-stora': [
    ['Jag räknade 20 · 30 = 60. Två gånger tre är sex, och så en nolla!', 'Hur många nollor ska det vara?', 'Två, en från varje tal. 20 · 30 = 600.'],
    ['Man gör ett tal tio gånger större genom att sätta dit en nolla. Så 1,5 blir 1,50. Hm. Det blev inte större.', 'Vad blir tio gånger 1,5?', '15. Siffrorna flyttar ett steg åt vänster, det räcker inte att sätta dit en nolla.'],
  ],
  'problemlosning-flerstegs': [
    ['Biljetten kostar 45 kronor. Tre drakar ska in, och vi har 200 kronor. Jag svarade 135! Kassörskan ville veta växeln.', 'Vad glömde draken?', 'Det sista steget. 3 · 45 = 135, och sedan 200 − 135 = 65 kronor tillbaka.'],
    ['24 ungar ska åka båt. 5 får plats i varje. 24 / 5 är 4 och lite till, så jag tog fram 4 båtar. Några simmade.', 'Hur många båtar behövs?', 'Fem. Fyra båtar tar 20, och de fyra sista behöver också en båt.'],
  ],
  // ---- Bråkberget: Bråkbjörnen ----
  'brak-intro': [
    ['Jag delade kakan på två: en stor bit till mig och en liten till min syster. Två bitar, alltså hälften var!', 'Är det hälften var?', 'Nej! Hälften betyder att bitarna är lika stora.'],
    ['Kakan har fyra bitar och jag åt en. Alltså åt jag en tredjedel, för tre är kvar!', 'Hur stor del åt björnen?', 'En fjärdedel. Man räknar alla bitar, även den som är uppäten.'],
  ],
  'brak-jamfora': [
    ['Jag fick välja mellan 1/2 och 1/8 kaka. Åtta är störst, så jag tog 1/8. Så liten bit har jag aldrig fått.', 'Vilken bit är störst?', '1/2. Ju fler bitar kakan delas i, desto mindre blir varje bit.'],
    ['Jag ville ha 2/4 av kakan, inte bara 1/2. Man ska ju alltid ta mer.', 'Vad är skillnaden?', 'Ingen alls! 2/4 är precis lika mycket som 1/2.'],
  ],
  'decimal-intro': [
    ['0,12 är mer än 0,5. Tolv är ju mycket mer än fem!', 'Vilket tal är störst?', '0,5. Det är fem tiondelar. 0,12 är bara en tiondel och två hundradelar.'],
    ['Jag hoppade 1,3 meter. Alltså en meter och tre centimeter!', 'Hur långt hoppade björnen?', 'En meter och 30 centimeter. Trean är tiondelar av en meter.'],
  ],
  'decimal-rakna': [
    ['Jag räknade 0,5 + 0,5 = 0,10. Fem och fem är tio!', 'Vad blir det egentligen?', 'Tio tiondelar är en hel. 0,5 + 0,5 = 1.'],
    ['Jag räknade 3,4 + 2 = 3,6. Jag la tvåan längst bak, där var det plats.', 'Var ska tvåan vara?', 'Hos de hela talen. 3,4 + 2 = 5,4.'],
  ],
  'brak-rakna': [
    ['Jag räknade 1/4 + 1/4 och fick 2/8. Mer kaka blev mindre kaka. Mystiskt.', 'Vad gjorde björnen för fel?', 'Den la ihop nämnarna också. Bitarna är fortfarande fjärdedelar: 1/4 + 1/4 är 2/4, alltså en halv.'],
    ['Jag hade en hel kaka och åt 3/5. Då finns det 3/5 kvar, eller hur?', 'Hur mycket är kvar?', '2/5. En hel är 5/5, och 5 − 3 = 2.'],
  ],
  'procent-intro': [
    ['Jackan kostade 200 kronor och det var 50 procent rabatt. 200 minus 50 är 150. Kassan sa något annat!', 'Vad kostade jackan?', '100 kronor. 50 procent är hälften, inte 50 kronor.'],
    ['Jag åt 10 procent av 80 bär. Alltså tio bär!', 'Hur många bär åt björnen?', 'Åtta. 10 procent är en tiondel. 80 / 10 = 8.'],
  ],
  'brak-decimal-procent': [
    ['1/4 är detsamma som 1,4. Man byter bara strecket mot ett komma!', 'Vad är 1/4 som decimaltal?', '0,25. En fjärdedel av hundra är 25, så det är också 25 procent.'],
    ['0,7 är 7 procent. Sjuan står ju där!', 'Hur många procent är 0,7?', '70 procent. Sju tiondelar är detsamma som sjuttio hundradelar.'],
  ],
  // ---- Mönsterskogen: Mönsterormen ----
  'monster-enkla': [
    ['Ssss, mitt halsband går röd, blå, röd, blå, blå. Vackert!', 'Var blev det fel?', 'På slutet. Efter blå ska det komma röd igen.'],
    ['Klapp, stamp, klapp, stamp, klapp … och sen vet jag inte. Jag har ju inga fötter.', 'Vad kommer sen?', 'Stamp!'],
  ],
  'talfoljder-1': [
    ['Jag hoppade 2, 4, 6, 9. Jag landade i en buske.', 'Vart skulle ormen ha hoppat?', 'Till 8. Hoppen är två steg varje gång.'],
    ['5, 10, 15 … nästa är 16! Det är ju talet efter.', 'Vad är nästa tal i ormens rad?', '20. Raden hoppar fem steg varje gång.'],
  ],
  'likhetstecken': [
    ['Det stod 8 + 4 = ? + 5. Jag skrev 12, för 8 + 4 är tolv. Ssså lätt!', 'Vad ska stå i rutan?', '7. Båda sidor ska vara lika mycket: 8 + 4 = 7 + 5.'],
    ['Likhetstecknet betyder "nu kommer svaret". Så 6 = 6 är obegripligt. Var är uppgiften?', 'Vad betyder likhetstecknet?', 'Att det är lika mycket på båda sidor. 6 = 6 är helt sant.'],
  ],
  'oppna-utsagor-100': [
    ['Något plus 30 är 70. Jag la ihop dem och fick 100. Ssssäkert!', 'Vad är det gömda talet?', '40. 40 + 30 = 70.'],
    ['Något minus 20 är 50. Då är det 30, för man tar ju bort!', 'Vad är det gömda talet?', '70. Man tog bort 20 och hade 50 kvar, så det var fler från början. 70 − 20 = 50.'],
  ],
  'monster-regler': [
    ['3, 6, 12 … jag la till tre, så nästa är 15. Ssss?', 'Vad är nästa tal?', '24. Talen dubblas varje gång. 12 · 2 = 24.'],
    ['Ett bord har 4 stolar. Två bord ihop i en rad har 6. Alltså har tre bord 9 stolar!', 'Hur många stolar får plats?', '8. Varje nytt bord ger två stolar till: 4, 6, 8.'],
  ],
  'enkla-ekvationer': [
    ['x + 5 = 12. Jag la på fem till och fick 17. Nu är x jättetungt.', 'Vad är x?', '7. Man tar bort femman i stället. 12 − 5 = 7.'],
    ['3x betyder trettio och något. Står det 3x = 12 är något på tok!', 'Vad betyder 3x?', 'Tre gånger x. 3 · 4 = 12, så x är 4.'],
  ],
  'ekvationer-tva-steg': [
    ['2x + 3 = 11. Jag delade elva på två först och slog knut på mig.', 'Vad ska ormen göra först?', 'Ta bort trean: 2x = 8. Sedan delar man på två, så x är 4.'],
    ['x plus x plus 1 är 9. Två olika x, ett är 5 och ett är 3!', 'Kan x vara två olika tal?', 'Nej, samma bokstav är samma tal. 4 + 4 + 1 = 9, så x är 4.'],
  ],
  // ---- Formernas berg: Stenjätten ----
  'former-2d': [
    ['Jag ställde en kvadrat på hörnet. Nu är den ingen kvadrat längre. Förlåt.', 'Är det en kvadrat än?', 'Ja! Den har fyra lika långa sidor och fyra likadana hörn, hur man än vrider den.'],
    ['En triangel har tre hörn och fyra sidor. Jag har själv huggit en.', 'Hur många sidor har en triangel?', 'Tre! Tre hörn och tre sidor.'],
  ],
  'former-3d': [
    ['Min boll är en cirkel. Fast den rullar åt alla håll.', 'Vad heter bollens form?', 'Klot! En cirkel är platt.'],
    ['En kub har fyra sidor. En framåt, en bakåt, en åt vart håll. Resten räknas inte.', 'Vilka två glömde jätten?', 'Toppen och botten! En kub har sex sidor.'],
  ],
  'klockan-hel-halv': [
    ['Halv fyra betyder att klockan är fyra och en halv timme till. Jag kom en timme för sent.', 'När är klockan halv fyra?', 'En halvtimme FÖRE fyra, alltså mellan tre och fyra.'],
    ['Den lilla visaren är liten, så den visar minuterna. Små saker är små.', 'Vad visar den lilla visaren?', 'Timmarna! Den stora visar minuterna.'],
  ],
  'klockan-kvart': [
    ['Kvart i sju. Den lilla visaren pekade nästan på sju, så jag väntade till kvart i åtta.', 'Var pekar den lilla visaren när klockan är kvart i sju?', 'Nästan på sju. Det är bara 15 minuter kvar till sju.'],
    ['Kvart över två. Kvart låter som fyra, så den stora visaren ska peka på fyran.', 'Var pekar den stora visaren vid kvart över?', 'På trean. Det har gått 15 minuter, en fjärdedel av varvet.'],
  ],
  'matning-langd': [
    ['Jag mätte min fot med linjalen, men började på ettan. Tolv centimeter!', 'Hur lång är foten egentligen?', 'Elva centimeter. Man ska börja vid nollan.'],
    ['Farmors halsduk är 2 meter och min är 150 centimeter. 150 är mest, så min är längst!', 'Vilken halsduk är längst?', 'Farmors. Två meter är 200 centimeter.'],
  ],
  'klockan-minuter': [
    ['Den stora visaren pekar på fyran. Alltså har det gått fyra minuter.', 'Hur många minuter har det gått?', '20. Varje siffra är fem minuter. 4 · 5 = 20.'],
    ['Klockan är 15.30. Halv femton!', 'Vad är klockan?', 'Halv fyra på eftermiddagen. 15 är klockan tre, och en halvtimme till är halv fyra.'],
  ],
  'symmetri': [
    ['Jag vek en rektangel längs diagonalen. Hörnen stack ut åt alla håll.', 'Är diagonalen en spegellinje i en rektangel?', 'Nej, halvorna är lika stora men hamnar inte på varandra. Prova med ett papper!'],
    ['Bokstaven S är symmetrisk. Den är ju så jämn och fin.', 'Går det att spegla S med ett streck?', 'Nej. Prova med A i stället, det går på mitten.'],
  ],
  'omkrets': [
    ['Jag ska bygga staket runt hagen. Den är 5 meter lång och 3 meter bred, så jag köpte 8 meter. Fåren gick ut.', 'Hur mycket staket behövs?', '16 meter. Man måste gå runt alla fyra sidor. 5 + 3 + 5 + 3 = 16.'],
    ['Jag klippte bort ett hörn på mattan, så nu är det kortare att gå runt den. Fast jag klippte ut en liten kvadrat.', 'Blev det kortare?', 'Nej, precis lika långt! De två nya kanterna är lika långa som de två som försvann.'],
  ],
  'area': [
    ['Golvet är 4 meter långt och 3 meter brett. Jag gick runt och räknade: 14 rutor!', 'Hur många rutor täcker golvet?', '12. Jätten mätte kanten. Tre rader med fyra i varje: 3 · 4 = 12.'],
    ['Jag gjorde mattan dubbelt så lång och dubbelt så bred. Nu är den dubbelt så stor!', 'Hur mycket större blev mattan?', 'Fyra gånger så stor. Rita den och lägg ut fyra av den gamla.'],
  ],
  'vinklar': [
    ['Jag ritade samma vinkel med längre streck. Nu är vinkeln större!', 'Blev vinkeln större?', 'Nej. Vinkeln är hur mycket det öppnar sig, inte hur långa strecken är.'],
    ['Min triangel har två räta vinklar. Den vill inte gå ihop på toppen.', 'Varför går den inte ihop?', 'Vinklarna i en triangel är 180 grader tillsammans. Två räta tar slut på allt.'],
  ],
  'skala': [
    ['På kartan är det 5 centimeter till farmor. Det tar jag på två steg!', 'Hur långt är det om skalan är 1:1000?', '50 meter. Varje centimeter är 1 000 centimeter, alltså 10 meter.'],
    ['Skala 1:2 betyder att bilden är dubbelt så stor som jag. Pappret tog slut.', 'Hur stor är bilden i skala 1:2?', 'Hälften så stor som verkligheten.'],
  ],
  // ---- Diagramöarna: Plottrig ----
  'sortera-tabeller': [
    ['Jag sorterade fiskarna: röda, blå och stora. Den stora röda vet jag inte var jag ska lägga!', 'Vad gick på tok?', 'Plottrig blandade två sorter. Man får sortera efter färg ELLER efter storlek.'],
    ['Fyra streck och ett snett över. Det är fyra, för det sneda är bara ett pynt. Blubb!', 'Hur många är det?', 'Fem! Det sneda strecket räknas också.'],
  ],
  'stapeldiagram': [
    ['Stapeln med krabbor är 6 och den med fiskar är 4. Hur många fler krabbor? Sex! Blubb.', 'Hur många fler krabbor är det?', 'Två. Man jämför staplarna. 6 − 4 = 2.'],
    ['Jag ritade en jättebred stapel för snäckor. Bredast vinner!', 'Vad ska man titta på?', 'Höjden! Alla staplar ska vara lika breda, annars luras man.'],
  ],
  'diagram-lasa': [
    ['Stapeln når två streck upp. Alltså 2 fiskar! Det står visst 10 vid första strecket.', 'Hur många fiskar är det?', '20. Man måste läsa hur mycket varje streck är värt.'],
    ['Linjen lutar nedåt, så båten åkte utför. Det var ett diagram över temperaturen.', 'Vad betyder det att linjen går ner?', 'Att det blev kallare. En linje visar hur något ändras, den är ingen bild av en backe.'],
  ],
  'medelvarde': [
    ['Jag har 2, 4 och 9 snäckor i mina påsar. Medelvärdet är 4, för det står i mitten!', 'Vad är medelvärdet?', '5. Lägg ihop allt och dela lika. 2 + 4 + 9 = 15, och 15 / 3 = 5.'],
    ['Medelvärdet är 5 fiskar om dagen. Alltså fick jag exakt 5 varje dag!', 'Måste det vara så?', 'Nej. Det kan ha varit 2 en dag och 8 en annan. Medelvärdet är som om man delat lika.'],
  ],
  'sannolikhet-intro': [
    ['Jag slog en sexa två gånger. Nu kan det omöjligt bli en sexa till!', 'Kan det bli en sexa igen?', 'Ja, chansen är precis lika stor som förut. Tärningen minns ingenting.'],
    ['Det blir regn eller inte regn. Två saker, alltså femtio procent. Varje dag!', 'Är chansen alltid femtio procent?', 'Nej. Att det finns två möjligheter betyder inte att de är lika troliga.'],
  ],
  // ---- Sambandsgrottan: Procentspöket ----
  'dubbelt-halften': [
    ['Dubbelt av 8 är 10. Jag la till två, för dubbelt betyder ju två. Buu?', 'Vad är dubbelt av 8?', '16. Dubbelt är lika mycket en gång till. 8 + 8 = 16.'],
    ['Hälften av 14 är 12. Jag tog bort två!', 'Vad är hälften av 14?', '7. Man delar i två lika stora högar. 7 + 7 = 14.'],
  ],
  'proportionalitet': [
    ['2 äpplen kostar 6 kronor. Jag ville ha 4, två fler, så jag la fram 8 kronor.', 'Vad kostar 4 äpplen?', '12 kronor. Dubbelt så många äpplen kostar dubbelt så mycket. 2 · 6 = 12.'],
    ['En spökdräkt torkar på 1 timme. Jag hängde ut 5, så jag väntade i 5 timmar.', 'Hur lång tid tar fem dräkter på samma lina?', 'En timme! De torkar samtidigt. Allt blir inte dubbelt för att det är fler.'],
  ],
  'koordinatsystem': [
    ['Skatten låg på (2, 5). Jag gick två upp och fem åt höger, rakt in i en vägg. Som tur är går jag igenom.', 'Hur skulle spöket ha gått?', 'Först två åt höger, sedan fem upp. Man går längs golvet innan man klättrar.'],
    ['(0, 4) finns inte, för man får inte gå noll steg!', 'Var ligger (0, 4)?', 'Rakt ovanför origo: inga steg åt höger och fyra steg upp.'],
  ],
  'grafer': [
    ['Linjen är platt i mitten. Då går spöket på plan mark!', 'Grafen visar hur långt spöket gått. Vad betyder den platta biten?', 'Att spöket står still. Tiden går, men sträckan blir inte längre.'],
    ['Den här linjen är brantast, så det var den tröttaste. Uppför är ju jobbigt!', 'Grafen visar sträcka och tid. Vem är snabbast?', 'Den med brantast linje. Den hinner längst på samma tid.'],
  ],
}

export const blunderFor = (momentId: string, day: number): BossBlunder | undefined => {
  const rows = BOSS_BLUNDERS[momentId]
  if (!rows) return undefined
  const [said, ask, answer] = rows[Math.abs(day) % rows.length]
  return { said, ask, answer }
}
