// The tunes everybody knows by the fire, in ABC (abc.js). All of them are old enough to be nobody's, but for the last two, which are ours (Hearthlight is wingnut's, and the other one is for the four robots of Loose End to sing). A new one is a text here, and nothing else: its chord symbols are what the chords, the bass and the second voice are made of, and the lines that begin with w: are what whoever sings it sings, a second one under the same music for the second time through it. Author: wingnut.
"use strict";
const TUNES = [
  `X:1
T:Drunken Sailor
C:Shanty
M:4/4
L:1/8
Q:1/4=168
K:Ddor
|:"Dm"A2AA A2AA|A2D2 F2A2|"C"G2GG G2GG|G2C2 E2G2|
w:What shall we do with the drunk-en sail-or, what shall we do with the drunk-en sail-or,
w:Put him in the long-boat till he's so-ber, put him in the long-boat till he's so-ber,
w:Tick-le his feet with a sea-gull's feath-er, tick-le his feet with a sea-gull's feath-er,
w:That's what we do with a drunk-en sail-or, that's what we do with a drunk-en sail-or,
"Dm"A2AA A2AA|A2B2 c2d2|"C"c2A2 G2E2|"Dm"D4 D4:|
w:What shall we do with the drunk-en sail-or, ear-ly in the morn-ing?
w:Put him in the long-boat till he's so-ber, ear-ly in the morn-ing.
w:Tick-le his feet with a sea-gull's feath-er, ear-ly in the morn-ing.
w:That's what we do with a drunk-en sail-or, ear-ly in the morn-ing.
|:"Dm"A6 A2|A2D2 F2A2|"C"G6 G2|G2C2 E2G2|
w:Hoo-ray, up she ris-es, hoo-ray, up she ris-es,
"Dm"A6 A2|A2B2 c2d2|"C"c2A2 G2E2|"Dm"D4 D4:|
w:hoo-ray, up she ris-es, ear-ly in the morn-ing.`,
  `X:2
T:The Swallowtail Jig
C:Traditional
M:6/8
L:1/8
Q:3/8=108
K:Edor
|:"Em"GEE BEE|GEE BAG|"D"FDD ADD|dcd "Bm"AGF|
"Em"GEE BEE|GEE B2c|"D"dcd "Bm"AGF|"Em"GEE E3:|
|:"Em"Bcd e2f|e2f edB|Bcd e2f|"D"edB d3|
"Em"Bcd e2f|e2f edB|"D"dcd "Bm"AGF|"Em"GEE E3:|`,
  `X:3
T:The Kesh Jig
C:Traditional
M:6/8
L:1/8
Q:3/8=112
K:G
|:"G"G3 GAB|"D"A3 ABd|"G"edd gdd|"C"edB "D"dBA|
"G"G3 GAB|"D"A3 ABd|"G"edd gdB|"D"AGF "G"G3:|
|:"G"B2B dBd|"C"ege "G"dBA|"G"B2B dBG|"D"ABA AGA|
"G"B2B dBd|"C"ege "G"dBd|"C"g3 "D"aga|"G"bgg g3:|`,
  `X:4
T:Greensleeves
C:Traditional
M:6/8
L:1/8
Q:3/8=62
K:Am
A|:"Am"c2d e>fe|"G"d2B G>AB|"Am"c2A A>^GA|"E"B2^G E2A|
w:A-las, my love, you do me wrong, to cast me off dis-cour-_teous-ly, _ _ for
"Am"c2d e>fe|"G"d2B G>AB|"Am"c>BA "E"^G>^F^G|"Am"A3 A3:|
w:I have lov-ed you so long, de-light-ing in your com-pa-_ny. _ _
|:"C"g3 g>fe|"G"d2B G>AB|"Am"c2A A>^GA|"E"B2^G E3|
w:Green-sleeves was all my joy, _ _ _ green-sleeves was my de-light, _ _
"C"g3 g>fe|"G"d2B G>AB|"Am"c>BA "E"^G>^F^G|"Am"A3 A3:|
w:green-sleeves was my heart of gold, and who but my la-dy _ green-sleeves. _`,
  `X:5
T:Auld Lang Syne
C:Traditional
M:4/4
L:1/8
Q:1/4=96
K:F
C2|"F"F3F F2A2|"C"G3F G2A2|"F"F3F A2c2|"Bb"d6 d2|
w:Should auld ac-quaint-ance be for-got, and nev-er brought to mind, should
"F"c3A A2F2|"C"G3F G2A2|"Dm"F3D "Bb"D2C2|"F"F6 d2|
w:auld ac-quaint-ance be for-got, and days of auld lang syne? For
"F"c3A A2F2|"C"G3F G2d2|"F"c3A A2c2|"Bb"d6 f2|
w:auld _ lang _ syne, _ my dear, for _ auld lang syne, we'll
"F"c3A A2F2|"C"G3F G2A2|"Dm"F3D "Bb"D2C2|"F"F6|
w:take a cup of kind-ness yet, for auld _ lang _ syne.`,
  `X:6
T:Hearthlight
C:Wingnut
M:3/4
L:1/8
Q:1/4=126
K:D
|:"D"F2 A2 d2|"A"c3B A2|"Bm"B2 d2 f2|"G"e3d B2|
w:There's a light on the shore when the day goes be-low,
"D"A2 F2 A2|"G"B3A G2|"Em"E2 G2 B2|"A"A4 A2|
w:and it burns all the night for a boat, home-ward
"D"F2 A2 d2|"A"c3d e2|"Bm"f2 e2 d2|"G"B4 d2|
w:com-ing slow, by the stars o-ver-head, home. So
"D"A2 d2 F2|"A"E3F G2|"D"F2 D2 E2|D6:|
w:leave the door on the latch for the hearth-light.
|:"G"g3f e2|"D"f2 d2 A2|"Em"B2 e2 g2|"A"f3e c2|
w:Sing it low, sing it slow, sing it once more for me,
"Bm"d2 f2 b2|"G"b3a g2|"D"f2 a2 d2|"A"e4 A2|
w:and for all who are out on the wide o-pen
"G"g3f e2|"D"f2 d2 A2|"Em"B2 e2 g2|"A"f3e c2|
w:sea. Come on in, sit with us, there's a chair by the wall,
"Bm"d2 B2 f2|"G"g2 f2 e2|"A"d2 c2 E2|"D"D6:|
w:and a light on the hill for us all. _`,
  `X:7
T:Not Bad at All
C:Rivet
M:4/4
L:1/8
Q:1/4=96
K:C
V:1 name="Tenor"
=d2 =d2 |=f2 =f2 =f2 =f2 |^f4 ^f2 =c2 |=d2 =f3 =f =d2 |=f6 =d2 |
w:When the sun goes down at Loose End, and the tide is roll-ing in,
=e2 =e2 =g2 =e2 |=a4 ^d2 =c2 |=d2 =f2 =e2 =f2 |=e2 =e2 =c2 =a2 |
w:there are four of us who like to sing, and we test-ed it a-
=f6 =d2 |=g4 =g2 =g2 |=e2 =e2 =e4 |=f2 =f2 ^f2 ^f2 |
w:gain. Not bad at all, for ro-bots, who nev-er had
=f4 =b4 |=d2 =e2 ^d4 |=d4 ^d4 |^f2 ^d2 =d4- |
w:to breathe. Nev-er had to breathe, no, no, no.
=d8 |
w:_
V:2 name="Lead"
=F2 =F2 |=d2 =d2 =d2 =c2 |=d4 =c2 =A2 |=B2 =d3 =d =B2 |=d6 =B2 |
w:When the sun goes down at Loose End, and the tide is roll-ing in,
=c2 =c2 =e2 =c2 |^d4 =c2 =A2 |^A2 =d2 ^c2 =d2 |=c2 ^A2 =A2 ^d2 |
w:there are four of us who like to sing, and we test-ed it a-
=d6 ^A2 |^d4 ^d2 =d2 |^c2 ^c2 ^c4 |=d2 =d2 =d2 =d2 |
w:gain. Not bad at all, for ro-bots, who nev-er had
=d4 =f4 |^A2 ^A2 ^A4 |^A4 ^A4 |^A2 ^A2 ^A4- |
w:to breathe. Nev-er _ _ _ _ _ _
^A8 |
w:_
V:3 name="Baritone"
=D2 =D2 |^A2 ^A2 =G2 =G2 |=c4 =A2 ^F2 |=F2 =B3 =B =F2 |=B6 =F2 |
w:When the sun goes down at Loose End, and the tide is roll-ing in,
^A2 ^A2 ^A2 ^A2 |=c4 =A2 ^D2 |=F2 ^A2 =G2 =B2 |^A2 =G2 ^D2 =c2 |
w:there are four of us who like to sing, and we test-ed it a-
^A6 ^G2 |^A4 ^A2 ^A2 |^A2 ^A2 ^A4 |^A2 ^A2 =c2 =c2 |
w:gain. Not bad at all, for ro-bots, who nev-er had
=B4 =d4 |=G2 =G2 ^F4 |=F4 ^G4 |^F2 =A2 =F4- |
w:to breathe. Nev-er had to breathe, no, no, no.
=F8 |
w:_
V:4 name="Bass"
^A,,2 ^A,,2 |^A,,2 ^A,,2 ^A,,2 ^A,,2 |=D,4 =D,2 =D,2 |=G,,2 =G,,3 =G,, =G,,2 |=G,,6 =G,,2 |
w:When the sun goes down at Loose End, and the tide is roll-ing in,
=C,2 =C,2 =C,2 =C,2 |=F,,4 =F,,2 =F,,2 |^A,,2 ^A,,2 ^A,,2 =G,,2 |=C,2 =C,2 =F,,2 =F,,2 |
w:there are four of us who like to sing, and we test-ed it a-
^A,,6 ^A,,2 |^D,,4 ^D,,2 ^D,,2 |^F,,2 ^F,,2 ^F,,4 |^A,,2 ^A,,2 =D,2 =D,2 |
w:gain. Not bad at all, for ro-bots, who nev-er had
=G,,4 =G,,4 |=G,2 =C,2 ^D,4 |=F,4 =C,4 |^D,2 =F,2 ^A,,4- |
w:to breathe. Nev-er had to breathe, no, no, no.
^A,,8 |
w:_`,
];
