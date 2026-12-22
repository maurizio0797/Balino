'use strict';
// ===== Typen =====
const TY=['Normal','Flora','Glut','Flut','Volt','Fels','Frost','Wind','Schatten','Licht','Gift'];
const TC=['#a8a090','#58b848','#f06838','#4890f0','#e8b820','#a08858','#58c0e0','#8098f0','#6050a0','#e8c840','#a050c0'];
// EFF[angreifer]=[stark gegen, schwach gegen]
const EFF=[[[],[5]],[[3,5],[2,1,7,10]],[[1,6],[3,5,2]],[[2,5],[1,3]],[[3,7],[1,4,5]],[[2,6,7,4],[5,1]],[[1,7],[2,6,3]],[[1,10],[5,4,6]],[[9,7],[8,2]],[[8,10],[9,1]],[[1,9],[10,5,8]]];
function eff(a,d){return d<0?1:EFF[a][0].includes(d)?2:EFF[a][1].includes(d)?.5:1}

// ===== Attacken: je Typ 5 Angriffe + 1 Hilfsattacke =====
const MVN=[
['Rempler','Prankenhieb','Wirbelschlag','Wuchtstoß','Urgewalt','Kampfschrei'],
['Blattschnitt','Dornenranke','Blütensturm','Wurzelschlag','Urwaldzorn','Heilblüte'],
['Funkenbiss','Flammenstoß','Glutwirbel','Feuersäule','Sonnenglut','Anheizen'],
['Wasserstoß','Schaumsalve','Wellenbrecher','Sturzflut','Tiefseezorn','Quellsegen'],
['Funkenschlag','Blitzzahn','Kettenblitz','Donnerkeil','Gewitterzorn','Aufladen'],
['Kieselwurf','Geröllschlag','Felsramme','Erdspalter','Bergsturz','Steinhaut'],
['Frosthauch','Eisdorn','Raureifwirbel','Gletscherstoß','Ewiger Winter','Eispanzer'],
['Böenstoß','Federklinge','Luftsichel','Sturmsturz','Orkanauge','Rückenwind'],
['Schattenbiss','Nachtklaue','Finsterpuls','Albtraumwoge','Leere Stille','Angstblick'],
['Lichtfunke','Strahlenlanze','Morgenglanz','Sonnenlied','Sternensturz','Lichtsegen'],
['Giftdorn','Säurespucke','Sporenwolke','Giftflut','Seuchenhauch','Lähmsporen']];
const UFX=['atk+','heal','atk+','heal','spd+','def+','def+','spd+','atk-','heal','par'];
const UTX={'atk+':'Erhöht den eigenen Angriff','def+':'Erhöht die eigene Abwehr','spd+':'Erhöht das eigene Tempo','atk-':'Senkt den Angriff des Gegners','heal':'Heilt die Hälfte der KP','par':'Lähmt den Gegner'};
const MV=[];
MVN.forEach((r,t)=>r.forEach((n,i)=>MV.push(i<5?{n,t,p:[40,55,70,90,115][i],a:[100,100,95,90,85][i]}:{n,t,p:0,a:100,u:UFX[t]})));
const mvId=(t,i)=>t*6+i;

// ===== Animos =====
// [Name,Typ1,Typ2,KP,Ang,Abw,Tempo,EntwLv,Körper,Farbe1,Farbe2,Farbe3,Merkmale,Fangrate,Dex]
const SPD=[
['Moosel',1,-1,46,48,52,42,16,'blob','#7ccf5a','#3f9143','#ffe27a','l',.45,'Auf seinem Rücken wächst weiches Moos. Es schläft gern im Morgentau.'],
['Farnox',1,-1,62,66,66,58,34,'quad','#5fba52','#2f7f3c','#ffe27a','lts',.3,'Sein Farnschweif rollt sich ein, wenn Gefahr droht.'],
['Sylvaron',1,9,84,86,84,76,0,'quad','#4fae58','#2a6f3a','#fff0a0','lhtsmg',.1,'Der Hüter alter Wälder. In seinem Geweih blüht Licht.'],
['Glimmko',2,-1,42,54,42,52,16,'quad','#ff8a4a','#c94a2a','#ffe066','etf',.45,'Sein Schweif glimmt wie ein Lagerfeuer. Es ist neugierig und frech.'],
['Brandur',2,-1,60,72,56,66,34,'quad','#f06a3a','#a83a22','#ffd24a','etfm',.3,'Seine Mähne knistert. Wer es reizt, riecht Rauch.'],
['Pyrathos',2,5,80,94,78,80,0,'quad','#e2522e','#5a3a3a','#ffc83a','ehtfms',.1,'Ein Jäger aus Magma. Seine Schritte lassen Stein glühen.'],
['Tropfli',3,-1,48,46,50,46,16,'blob','#6ab8ff','#2f78d8','#ffffff','aF',.45,'Ein verspielter Tropfen. Es hüpft in jede Pfütze.'],
['Wogar',3,-1,64,62,64,62,34,'snake','#4a9cf0','#2560b8','#c8f0ff','F',.3,'Es gleitet lautlos durch Flüsse und liebt starke Strömung.'],
['Maelstryx',3,8,86,84,82,80,0,'snake','#2f6fd0','#2a2f6a','#9ff0ff','Fhsg',.1,'Die Schlange der Tiefe. Wo sie taucht, entsteht ein Strudel.'],
['Knabbs',0,-1,40,44,38,50,18,'quad','#c9a877','#8a6a45','#ffffff','Et',.7,'Es knabbert an allem. Sogar an Wanderschuhen.'],
['Knabbrax',0,-1,68,74,60,72,0,'quad','#b8905a','#6e4f30','#ffffff','EtS',.4,'Seine Zähne schneiden durch Holz wie durch Butter.'],
['Flatterling',7,-1,38,42,36,56,15,'bird','#b8d0ff','#6f8fe0','#ffb84a','',.7,'Ein kleiner Vogel, der bei jedem Windstoß tanzt.'],
['Böenfalk',7,-1,56,62,50,76,32,'bird','#8fb0f8','#4f6fd0','#ffb84a','h',.4,'Es reitet auf Böen und sieht eine Maus aus großer Höhe.'],
['Sturmaar',7,4,74,84,66,96,0,'bird','#6f8ff0','#2f3f90','#ffd84a','hg',.15,'Wenn es mit den Flügeln schlägt, zucken Blitze.'],
['Raupix',10,-1,36,34,36,36,9,'bug','#b8e06a','#8050b8','#ff7ab0','ap',.8,'Seine Punkte warnen: Ich schmecke scheußlich.'],
['Kokonis',10,-1,46,30,62,24,20,'blob','#c8b8e0','#8050b8','#ff7ab0','k',.6,'Es wartet still in seiner Hülle. Innen brodelt es.'],
['Toxifalter',10,7,64,70,58,82,0,'bug','#a868d8','#f070b0','#fff07a','wap',.3,'Der Staub seiner Flügel schimmert schön und brennt auf der Haut.'],
['Funkel',4,-1,36,46,34,62,24,'blob','#ffe066','#f0a820','#ffffff','ag',.6,'Ein lebender Funke. Es kitzelt, wenn man es streichelt.'],
['Blitzar',4,-1,62,80,56,98,0,'quad','#ffd43a','#40406a','#ffffff','etS',.3,'Es rennt schneller als der Donner hinter seinem Blitz.'],
['Kieselin',5,-1,44,48,60,24,20,'rock','#b0a488','#7a6e58','#ffe27a','',.7,'Es sieht aus wie ein Stein. Bis es blinzelt.'],
['Granitor',5,-1,60,68,82,32,36,'rock','#9a8e78','#62584a','#ffe27a','s',.4,'Es rollt Berge hinunter und lacht dabei.'],
['Monolithos',5,-1,84,90,110,36,0,'rock','#857a6a','#4a4238','#7ae0ff','sc',.15,'Uralt wie die Berge. In seinen Kristallen schläft ein Echo.'],
['Pfützel',3,-1,42,40,40,46,22,'blob','#7ad0d8','#3a98a8','#ffffff','t',.7,'Es lebt in Pfützen und zieht bei Regen um.'],
['Teichard',3,10,70,72,68,60,0,'biped','#4fb8a0','#7a50a8','#fff07a','p',.4,'Seine Haut ist glitschig und giftig. Es quakt in tiefem Bass.'],
['Pilzling',1,10,44,40,48,30,26,'blob','#f4e6c8','#d85a5a','#ffffff','M',.65,'Es steht stundenlang still und tut so, als wäre es ein Pilz.'],
['Sporagon',1,10,76,78,80,48,0,'biped','#e8d8b0','#b84a6a','#ffffff','Ms',.3,'Wer seine Sporen einatmet, träumt sehr seltsam.'],
['Aschlin',2,-1,40,46,40,48,25,'blob','#8a7a78','#f07a3a','#ffd24a','f',.65,'Ein Häufchen warmer Asche mit großen Augen.'],
['Schlackor',2,5,72,84,86,40,0,'rock','#6a5450','#f0642a','#ffd24a','fs',.3,'In seinen Rissen fließt Lava. Es liebt heiße Bäder.'],
['Nebelin',8,-1,36,44,34,50,22,'ghost','#b0a8e0','#6a5ab8','#ffffff','',.6,'Ein Stück Nebel, das gelernt hat zu kichern.'],
['Spukat',8,-1,54,64,48,72,40,'ghost','#8a78d0','#4a3a90','#ffe27a','e',.4,'Es schleicht durch Wände und stiehlt gern Socken.'],
['Umbrazar',8,-1,76,92,70,88,0,'ghost','#5a4aa8','#2a2050','#ff5a7a','ehg',.15,'Wo es schwebt, werden Schatten länger.'],
['Frostel',6,-1,42,44,48,40,34,'blob','#d0f0ff','#7ac8e8','#ffffff','c',.6,'Ein Eisklumpen mit kalten Füßen und warmem Herzen.'],
['Glazior',6,5,78,82,98,38,0,'rock','#a8dcf0','#5aa0c8','#ffffff','cs',.3,'Ein wandernder Gletscher. Er hat es nie eilig.'],
['Schneehupf',6,0,44,46,40,62,30,'quad','#f4f8ff','#b8d0e8','#ff9ab0','Et',.6,'Es hüpft so leicht, dass es keine Spuren hinterlässt.'],
['Firnbock',6,0,76,86,72,84,0,'quad','#e8f0fa','#8aa8c8','#c8f0ff','hmt',.3,'Mit seinen Hörnern bricht es Eisplatten wie Zwieback.'],
['Lumi',9,-1,38,40,38,52,25,'blob','#fff4b0','#ffd24a','#ffffff','ag',.35,'Ein kleines Licht, das Menschen in der Nacht nach Hause führt.'],
['Lumina',9,-1,58,62,56,72,45,'ghost','#fff0a0','#f8c040','#ff9ad0','wag',.25,'Es singt ohne Stimme. Man hört es nur mit dem Herzen.'],
['Auroriel',9,7,80,90,78,96,0,'bird','#fff4c0','#f0a840','#ff8ac0','hwg',.1,'Sein Flug malt das Morgenrot an den Himmel.'],
['Dornigel',1,-1,46,50,58,34,28,'quad','#8ab85a','#5a7a3a','#ff7a8a','s',.6,'Es rollt sich ein und wird zur stacheligen Kugel.'],
['Stachelord',1,5,78,88,100,40,0,'quad','#6a9a4a','#5a4a3a','#ff7a8a','shm',.3,'Seine Stacheln sind hart wie Fels und wachsen immer nach.'],
['Zischel',10,-1,40,50,38,56,28,'snake','#b070d0','#6a3a90','#f0f07a','S',.6,'Es zischt nur, wenn es Angst hat. Also fast immer.'],
['Vipernox',10,8,70,90,64,86,0,'snake','#7a40a8','#2a1a40','#c8f04a','Shs',.3,'Sein Biss fühlt sich an wie eine kalte Nacht.'],
['Wolkuu',7,-1,48,40,44,50,33,'blob','#f0f4ff','#b8c8f0','#7ab0ff','g',.6,'Eine kleine Wolke. Wenn es weint, regnet es ein bisschen.'],
['Zyklonar',7,6,74,84,70,90,0,'ghost','#c8d8f8','#6a88d0','#ffffff','hg',.3,'Ein Wirbelsturm mit schlechter Laune.'],
['Erzling',5,4,44,48,60,36,30,'rock','#8a94a8','#4a5468','#ffe04a','a',.6,'Es knabbert Metall und brummt wie ein Trafo.'],
['Magnetitan',5,4,78,88,104,46,0,'rock','#6a7690','#39425a','#ffe04a','ahc',.3,'Kompasse spielen verrückt, wenn es in der Nähe ist.'],
['Korallin',3,5,46,42,58,32,27,'blob','#ff9ab8','#e05a88','#ffffff','s',.6,'Es wächst langsam und träumt vom großen Riff.'],
['Riffgard',3,5,80,76,106,36,0,'rock','#f07a9a','#3a78b8','#ffffff','Fs',.3,'Auf seinem Rücken wohnen hundert kleine Fische.'],
['Irrwisch',2,8,40,48,36,60,32,'ghost','#7a6ad0','#f08a3a','#ffe27a','f',.5,'Es lockt Wanderer vom Weg ab. Nur aus Spaß.'],
['Phantoglut',2,8,70,92,62,92,0,'ghost','#4a3a90','#f0642a','#ffe27a','fhg',.25,'Eine Flamme, die sich an alles erinnert, was sie verbrannt hat.'],
['Sandwühl',5,-1,44,52,50,44,24,'fish','#e8c88a','#b08a4a','#ffffff','',.6,'Es schwimmt durch Sand wie ein Fisch durch Wasser.'],
['Dünenhai',5,-1,76,96,76,72,0,'fish','#d8b070','#8a6430','#ffffff','Fs',.3,'Man sieht nur seine Flosse. Dann ist es zu spät.'],
['Zitterling',3,4,42,46,38,58,29,'fish','#7ae0e8','#f0d040','#ffffff','a',.6,'Es leuchtet im Dunkeln und kribbelt in der Hand.'],
['Aalstrom',3,4,74,88,66,90,0,'snake','#3ab0c8','#f0d040','#ffffff','Fg',.3,'Ein einziger Schlag von ihm lässt eine Stadt leuchten.'],
['Dämmerfux',8,-1,44,52,40,62,38,'quad','#5a5a8a','#2a2a4a','#ffd24a','et',.5,'Es erscheint genau dann, wenn die Sonne untergeht.'],
['Finstervulp',8,6,76,90,70,98,0,'quad','#3a3a6a','#a8c8f0','#7ae0ff','etmg',.25,'Sein Fell ist kalt wie Sternenlicht.'],
['Nyxarok',8,6,104,108,98,92,0,'dragon','#3a3070','#15122a','#7ae0ff','hsg',.06,'Die Stille zwischen den Tönen. Es ist nicht böse. Es ist die Pause.'],
['Aeonir',9,7,104,104,96,100,0,'dragon','#fff0b8','#f0a840','#ff8ac0','hg',.06,'Der erste Ton des Urlieds. Es singt, und die Welt atmet.']];
// ===== 77 weitere Animos (58–134) =====
SPD.push(
['Wuschel',0,-1,56,44,44,38,16,'quad','#e8d4b8','#fffaf0','#d8a070','',0.45,'Seine Wolle riecht nach Heu. Es folgt jedem, der freundlich pfeift.'],
['Wollbock',0,-1,74,62,62,56,34,'quad','#e8d4b8','#fffaf0','#d8a070','',0.3,'Es stupst gern mit den kleinen Hörnern. Meist aus Spaß.'],
['Widderon',0,-1,83,83,95,75,0,'quad','#dcc4a4','#fff8ec','#b88850','',0.1,'Seine gedrehten Hörner brechen Felsen. Die Herde folgt ihm blind.'],
['Knospi',1,-1,44,44,44,44,16,'blob','#9adc74','#4fae4a','#ffd24a','',0.45,'Es dreht seinen Keim immer zur Sonne. Nachts faltet es ihn ein.'],
['Blütana',1,-1,62,62,62,62,34,'blob','#a4e080','#ff8fb8','#ffe066','',0.3,'Ihr Blütenkranz duftet süß. Bienen begleiten sie überallhin.'],
['Florabella',1,9,83,83,77,95,0,'biped','#b0e68c','#ff7aa8','#ffe066','',0.1,'Wo sie tanzt, blühen am nächsten Morgen Blumen.'],
['Zündel',2,-1,44,44,38,56,16,'quad','#ff9a4a','#ffe2a8','#ffd24a','',0.45,'Es jagt seinem eigenen Flammenschweif hinterher.'],
['Lohkatz',2,-1,62,62,56,74,34,'quad','#f47a32','#b83a1a','#ffd24a','',0.3,'Auf seinem Rücken tanzen kleine Flammen, wenn es schnurrt.'],
['Infernox',2,8,83,93,77,83,0,'quad','#4a3040','#ff6a2a','#ffd24a','',0.1,'Ein Panther aus Rauch und Glut. Man sieht nur seine Mähne im Dunkeln.'],
['Quappel',3,-1,56,44,44,38,16,'blob','#6ab8f0','#ff9ac0','#fff0a0','',0.45,'Es paddelt mit den Kiemenbüscheln und gluckst dabei.'],
['Lurchon',3,-1,74,62,62,56,34,'biped','#5aa8e8','#ff8ab8','#fff0a0','',0.3,'Es lächelt immer. Selbst wenn es verliert.'],
['Tidalurch',3,-1,95,83,83,77,0,'biped','#3a8ad8','#ff7aa8','#ffe890','',0.1,'Es heilt seine Wunden in einer Nacht. Flüsse folgen seinem Schritt.'],
['Summsel',4,-1,44,44,38,56,16,'bug','#4a4058','#ffd23a','#fff08a','',0.45,'Sein Summen lädt die Luft auf. Haare stehen in seiner Nähe hoch.'],
['Stromkäfer',4,-1,62,72,56,62,34,'bug','#3a3a5a','#f0c020','#8ae8ff','',0.3,'Sein Horn knistert. Es lädt sich an Gewitterwolken auf.'],
['Donnerhorn',4,5,83,93,77,83,0,'bug','#2e3048','#e8b418','#7ae0ff','',0.1,'Wenn es mit dem Horn stößt, hört man den Donner im nächsten Tal.'],
['Bröckel',5,-1,44,44,56,36,16,'rock','#a89a84','#7ab85a','#8ae0e8','',0.45,'Ein Steinchen mit Füßen. Es rollt lieber, als zu laufen.'],
['Klippox',5,-1,62,62,74,54,34,'rock','#98897a','#7ab85a','#7adce8','',0.3,'In seinem Rücken wachsen Kristalle, einer pro Jahr.'],
['Gebirgon',5,-1,83,83,95,75,0,'rock','#8a7c70','#6aae52','#6ad8e8','',0.1,'Es schläft hundert Jahre und wird dabei für einen Hügel gehalten.'],
['Flöckli',6,-1,44,44,38,56,16,'quad','#eef6ff','#b8dcf4','#8ae0ff','',0.45,'Es fängt Schneeflocken mit der Nase. Jede einzelne.'],
['Eisluchs',6,-1,62,62,56,74,34,'quad','#e4f0fc','#9accf0','#7ad8ff','',0.3,'Seine Pfoten hinterlassen Raureif. Es jagt lautlos.'],
['Gletschar',6,5,83,93,77,83,0,'quad','#d4e6f8','#7ab8e8','#6ad0ff','',0.1,'Der König des ewigen Eises. Sein Atem lässt Wasserfälle erstarren.'],
['Piepsi',7,-1,44,44,38,56,16,'bird','#9ad0f0','#5a9ad8','#ffb84a','',0.45,'Es piepst, sobald der Wind dreht. Bauern hören auf sein Lied.'],
['Schwingel',7,-1,62,62,56,74,34,'bird','#7ab8e8','#3a78c8','#ffb84a','',0.3,'Es übt Sturzflüge, bis ihm schwindelig wird.'],
['Orkanis',7,-1,83,83,77,95,0,'bird','#5a9ae0','#2a58b0','#fff0a0','',0.1,'Ein Flügelschlag reicht, und der Himmel ist wolkenfrei.'],
['Schemchen',8,-1,44,44,44,44,16,'ghost','#8a78c8','#4a3a88','#c8f0ff','',0.45,'Es versteckt sich in Schatten und kichert leise.'],
['Dunkelwicht',8,-1,62,72,56,62,34,'ghost','#6a58b0','#32266a','#ff7ad0','',0.3,'Es stibitzt Socken. Immer nur eine.'],
['Nachtmahr',8,-1,83,93,77,83,0,'ghost','#4a3a88','#1e1640','#ff4a8a','',0.1,'Es reitet auf bösen Träumen. Wer es sieht, schläft schlecht.'],
['Kitzel',9,-1,44,44,38,56,16,'quad','#e2b070','#fff6d8','#ffe066','',0.45,'Seine Flecken leuchten im Mondlicht. Es ist sehr scheu.'],
['Lichthirsch',9,-1,62,62,62,62,34,'quad','#d8a460','#fff6d8','#ffe066','',0.3,'Sein Geweih fängt das erste Licht des Morgens.'],
['Solcervus',9,-1,83,83,83,83,0,'quad','#e6b868','#fffbe6','#ffe866','',0.1,'Man sagt, es trägt die Sonne über den Berg. In seinem Geweih wächst Laub aus Licht.'],
['Schleimi',10,-1,56,44,44,38,16,'blob','#b070d8','#7a3aa8','#c8f040','',0.45,'Es hinterlässt eine klebrige Spur. Die leuchtet nachts.'],
['Glibbor',10,-1,74,62,62,56,34,'blob','#a05ad0','#6a2a98','#c8f040','',0.3,'Es blubbert, wenn es nachdenkt. Das ist selten.'],
['Morastus',10,-1,95,83,83,77,0,'blob','#7a3aa8','#c8f040','#e0ff60','',0.1,'Ein Berg aus Sumpfschlamm. Was es verschluckt, taucht nie wieder auf.'],
['Schuppi',5,2,44,54,38,44,18,'biped','#c08858','#8a5a38','#ff9a3a','',0.45,'Es hustet Funken, wenn es niest. Dann erschrickt es selbst.'],
['Drakon',5,2,62,72,56,62,36,'quad','#b06a40','#e8a850','#ff8a2a','',0.3,'Seine Flügel tragen es noch nicht weit. Es übt jeden Tag.'],
['Urdrako',5,2,83,93,77,83,0,'quad','#8a4a34','#d89040','#ffb020','',0.1,'Ein Drache aus der Zeit vor den Wächtern. Unter seinen Schuppen glüht Magma.'],
['Welpino',0,-1,44,44,38,56,16,'quad','#a8a8b8','#f4f0e8','#e8b020','',0.45,'Es heult den Mond an, trifft aber noch keinen Ton.'],
['Rudelwolf',0,-1,62,72,56,62,34,'quad','#8a8aa0','#f0ece4','#e8b020','',0.3,'Es lässt nie ein Rudelmitglied zurück.'],
['Alphor',0,-1,83,93,77,83,0,'quad','#6a6a84','#e8e4f0','#e8b020','',0.1,'Sein Heulen hört man über drei Täler. Alle Wölfe antworten.'],
['Kaktini',1,-1,44,44,56,36,16,'blob','#6ac06a','#ff7aa8','#ffe066','',0.45,'Es möchte umarmt werden. Das ist leider keine gute Idee.'],
['Stachelkakt',1,-1,62,62,74,54,34,'blob','#58b060','#ff6a9a','#ffe066','',0.3,'Es speichert Wasser für ein ganzes Jahr.'],
['Kaktoross',1,5,83,83,95,75,0,'biped','#4a9a54','#ff5a8a','#f0e0b0','',0.1,'Ein wandernder Riese der Wüste. Seine Blüte öffnet sich nur bei Regen.'],
['Flossi',3,-1,44,44,38,56,16,'fish','#ff9a5a','#ffd8a0','#fff0a0','',0.45,'Es springt gern aus dem Wasser und platscht laut zurück.'],
['Schwarmfin',3,-1,62,62,56,74,34,'fish','#f07a3a','#ffe8c0','#fff0a0','',0.3,'Allein ist es scheu. Im Schwarm ist es furchtlos.'],
['Leviafin',3,-1,83,93,77,83,0,'fish','#3a6ab8','#8ad0f0','#ffd24a','',0.1,'Fischer erzählen von einem Schatten, größer als ihr Boot.'],
['Hoppel',0,-1,52,52,46,64,26,'biped','#c8a078','#ffc8d0','#ffffff','',0.4,'Es hüpft auch, wenn es stillstehen soll.'],
['Sprungor',0,-1,79,79,73,91,0,'biped','#b88a60','#ffb8c4','#ffffff','',0.15,'Mit einem Satz springt es über ein Haus.'],
['Glühwurm',9,-1,52,52,52,52,26,'bug','#5a6a4a','#8a9a5a','#f0ff70','',0.4,'Sein Hinterteil leuchtet warm. Kinder folgen ihm nach Hause.'],
['Laternox',9,7,79,79,73,91,0,'bug','#4a5a4a','#7a9058','#f4ff80','',0.15,'Es weist verirrten Wanderern den Weg durch die Nacht.'],
['Fledri',8,7,52,52,46,64,26,'blob','#7a68b8','#c890e0','#ffe066','',0.4,'Es schläft kopfüber und fällt dabei manchmal herunter.'],
['Nachtschwinge',8,7,79,79,73,91,0,'blob','#4a3a80','#a060c8','#ff5a6a','',0.15,'Es hört einen Herzschlag auf hundert Schritte.'],
['Schlängli',10,-1,52,52,46,64,26,'snake','#8ac850','#4a8a30','#c8f040','',0.4,'Es zischt, um gefährlich zu wirken. Es klappt nicht.'],
['Kobrax',10,-1,79,89,73,79,0,'snake','#6aa840','#3a6a28','#f0e040','',0.15,'Wenn es den Nackenschild spreizt, erstarrt seine Beute.'],
['Eiszapf',6,-1,52,52,64,44,26,'snake','#b8e0f8','#7ab8e8','#e8fbff','',0.4,'Es hängt wie ein Eiszapfen an Höhlendecken.'],
['Frostwyrm',6,-1,79,89,73,79,0,'snake','#98cff0','#5a9ad8','#dff6ff','',0.15,'Es gleitet durch Schneestürme, als wären sie Wasser.'],
['Kohlchen',2,5,52,52,64,44,26,'rock','#4a3a3a','#6a4a40','#ff8a2a','',0.4,'Ein Stück Kohle, das nie ausgeht. Im Winter sehr beliebt.'],
['Glutgolem',2,5,79,79,91,71,0,'rock','#3e3034','#5a3a34','#ff7a1a','',0.15,'In seinen Rissen fließt Lava. Es bewacht die Vulkane.'],
['Funkspatz',4,7,52,52,46,64,26,'bird','#f8d840','#c89a18','#fff6a0','',0.4,'Es sitzt gern auf Stromleitungen und zwitschert knisternd.'],
['Donnervogel',4,7,79,79,73,91,0,'bird','#f0c828','#3a3a5a','#fff8a0','',0.15,'Es fliegt dem Gewitter voraus. Sein Schrei klingt wie Donner.'],
['Pustel',7,1,52,52,46,64,26,'blob','#a8dc8a','#ffffff','#ffe066','',0.4,'Ein Windstoß trägt es kilometerweit. Es findet das lustig.'],
['Sturmpuster',7,1,79,79,73,91,0,'blob','#8ad08a','#f4fbff','#ffe066','',0.15,'Es pustet Wolken dorthin, wo Felder Regen brauchen.'],
['Krabbli',3,5,52,52,64,44,26,'bug','#f07a5a','#ff9a78','#fff0d0','',0.4,'Es läuft seitwärts und winkt mit der Schere.'],
['Scherenfürst',3,5,79,79,91,71,0,'bug','#d8563a','#f07a5a','#ffe8c0','',0.15,'Seine Scheren knacken Muscheln und Anker.'],
['Sternchen',9,-1,52,52,52,52,26,'blob','#ffe066','#ffb020','#fff8c8','',0.4,'Es fiel einst vom Himmel und sucht seitdem den Weg zurück.'],
['Astralux',9,-1,79,79,79,79,0,'ghost','#fff0a8','#ffc8f0','#ffe066','',0.15,'Es sammelt Wünsche und trägt sie zu den Sternen.'],
['Wurzli',1,-1,52,52,64,44,26,'biped','#a87a50','#6ac05a','#ffe066','',0.4,'Ein wandernder Baumstumpf. Es bleibt stehen, wenn man hinsieht.'],
['Altholz',1,-1,79,79,91,71,0,'biped','#8a6040','#58b050','#ffe066','',0.15,'Es ist älter als jedes Dorf. Vögel nisten in seiner Krone.'],
['Skorpi',10,5,52,62,46,52,26,'bug','#b89a68','#d8b880','#a050c0','',0.4,'Es vergräbt sich im Sand. Nur der Stachel schaut heraus.'],
['Stachelkönig',10,5,79,89,73,79,0,'bug','#8a6a8a','#b088b0','#c8f040','',0.15,'Ein Stich lähmt einen Riesen. Es herrscht über die Dünen.'],
['Tintli',3,8,52,52,52,52,26,'blob','#b88ae0','#ffd0f0','#ffffff','',0.4,'Wenn es sich erschrickt, spritzt es Tinte. Es erschrickt oft.'],
['Krakenox',3,8,79,89,73,79,0,'blob','#5a3a90','#ff8ac0','#ff5a8a','',0.15,'Es zieht ganze Schiffe in die Tiefe. Aus Neugier.'],
['Lunaris',9,8,77,77,77,77,0,'quad','#3a3a78','#c8b8ff','#fff0a0','',0.12,'Es erscheint nur bei Neumond. In seinem Fell funkeln Sterne.'],
['Eisenhauer',5,0,77,77,89,69,0,'quad','#7a6a60','#4a3e3a','#d8d0c8','',0.12,'Es rennt durch Felswände, statt außen herum.'],
['Aschenschwinge',2,7,77,77,71,89,0,'bird','#e8502a','#ffb030','#ffe066','',0.12,'Aus seiner Asche wächst neues Gras. Es brennt, ohne zu verbrennen.'],
['Abyssal',3,9,77,87,71,77,0,'fish','#2a3a6a','#4a5a9a','#8affe0','',0.12,'Sein Licht ist das einzige in der Tiefe. Folge ihm lieber nicht.'],
['Moorwisp',10,8,77,77,77,77,0,'ghost','#7ab070','#3a5a48','#c8ff70','',0.12,'Ein Irrlicht, das Wanderer ins Moor lockt und dann kichert.'],
['Prismion',6,9,77,77,89,69,0,'rock','#c8e8ff','#a0c8f0','#b8f4ff','',0.12,'Ein lebender Kristall. Es bricht Licht in tausend Farben.']);
const SP=SPD.map((r,i)=>({n:r[0],t1:r[1],t2:r[2],hp:r[3],atk:r[4],def:r[5],spd:r[6],ev:r[7],k:r[8],c1:r[9],c2:r[10],c3:r[11],f:r[12],cr:r[13],dx:r[14],st:1}));
SP.forEach((s,i)=>{if(s.ev){SP[i+1].st=s.st+1;SP[i+1].pre=i}});
SP.forEach(s=>{if(!s.ev&&s.st==2)s.st=3});
SP[56].st=SP[57].st=3;
function learnset(si){const s=SP[si],L=[];
 if(s.t1)L.push([1,0]);
 [1,8,17,27,38].forEach((l,i)=>L.push([l,mvId(s.t1,i)]));
 L.push([11,mvId(s.t1,5)]);
 if(s.t2>=0)[5,14,23,33,44].forEach((l,i)=>L.push([l,mvId(s.t2,i)]));
 else if(s.t1){L.push([14,1]);L.push([23,2])}
 return L.sort((a,b)=>a[0]-b[0])}

// ===== Items =====
const IT=[
{n:'Trank',d:'Heilt 30 KP',p:200,heal:30},
{n:'Supertrank',d:'Heilt 80 KP',p:600,heal:80},
{n:'Maxitrank',d:'Heilt alle KP',p:1500,heal:999},
{n:'Fangkapsel',d:'Fängt wilde Animos',p:150,ball:1},
{n:'Superkapsel',d:'Fängt deutlich besser',p:500,ball:1.8},
{n:'Beleber',d:'Weckt ein besiegtes Animo',p:1000,rev:1},
{n:'Heilkraut',d:'Heilt Gift, Brand, Lähmung',p:150,cure:1}];

// ===== Welt =====
const OPP={N:'S',S:'N',E:'W',W:'E'},INW={W:[1,0],E:[-1,0],N:[0,1],S:[0,-1]};
const AREAS=[
{n:'Lindhain',k:'town',b:'meadow',w:40,h:28,dir:'E',bl:['home','lab','house','house']},
{n:'Wiesenpfad',k:'route',b:'meadow',w:46,h:30,dir:'E',enc:[[58,3],[79,3],[103,2],[61,2],[9,4],[11,3],[14,3],[35,.4]],lv:[2,4],tr:2,it:[0,3,3]},
{n:'Farnstadt',k:'town',b:'forest',w:40,h:28,dir:'N',bl:['heal','shop','gym','house','house','house'],gym:0},
{n:'Flüsterwald',k:'route',b:'forest',w:32,h:46,dir:'N',enc:[[94,3],[70,3],[123,2],[105,2],[14,3],[24,3],[38,3],[17,2],[11,2]],lv:[6,9],tr:2,it:[0,3,6]},
{n:'Kieselhafen',k:'town',b:'beach',w:40,h:28,dir:'E',bl:['heal','shop','gym','house','house','house'],gym:1},
{n:'Salzküste',k:'route',b:'beach',w:48,h:30,dir:'E',enc:[[67,3],[100,3],[119,3],[117,2],[132,.4],[22,4],[46,3],[52,3],[11,2]],lv:[11,14],tr:3,it:[1,3,6]},
{n:'Echogrotte',k:'cave',b:'cave',w:32,h:42,dir:'N',enc:[[73,3],[107,3],[82,2],[19,4],[28,3],[44,3]],lv:[13,16],tr:1,it:[1,5,3]},
{n:'Glutfels',k:'town',b:'volcano',w:40,h:28,dir:'E',bl:['heal','shop','gym','house','house'],gym:2},
{n:'Aschenpfad',k:'route',b:'volcano',w:48,h:30,dir:'E',enc:[[64,3],[113,3],[91,2],[26,4],[19,3],[48,2],[40,3]],lv:[17,20],tr:3,it:[1,4,5]},
{n:'Dünenmark',k:'town',b:'desert',w:40,h:28,dir:'N',bl:['heal','shop','gym','house','house','house'],gym:3},
{n:'Sonnenwüste',k:'route',b:'desert',w:34,h:48,dir:'N',enc:[[97,3],[125,3],[109,3],[50,4],[40,3],[38,3],[44,2]],lv:[22,25],tr:3,it:[1,4,6,5]},
{n:'Nebelmoor',k:'town',b:'swamp',w:40,h:28,dir:'E',bl:['heal','shop','gym','house','house'],gym:4},
{n:'Irrlichtsumpf',k:'route',b:'swamp',w:50,h:30,dir:'E',enc:[[88,3],[127,3],[133,.6],[22,3],[24,3],[48,3],[28,3],[40,2]],lv:[27,30],tr:3,it:[1,4,5]},
{n:'Sturmhöh',k:'town',b:'mountain',w:40,h:28,dir:'N',bl:['heal','shop','gym','house','house','house'],gym:5},
{n:'Donnerpass',k:'route',b:'mountain',w:34,h:50,dir:'N',enc:[[115,3],[85,3],[130,.6],[42,4],[17,3],[44,3],[11,3]],lv:[31,34],tr:3,it:[2,4,5]},
{n:'Frostheim',k:'town',b:'snow',w:40,h:28,dir:'E',bl:['heal','shop','gym','house','house','house'],gym:6},
{n:'Firnfeld',k:'route',b:'snow',w:50,h:30,dir:'E',enc:[[76,3],[111,3],[31,4],[33,4],[42,2]],lv:[36,39],tr:3,it:[2,4,5]},
{n:'Kristallhöhle',k:'cave',b:'cave',w:34,h:44,dir:'N',ice:1,enc:[[134,.6],[121,2],[31,4],[19,3],[28,3],[44,2]],lv:[38,41],tr:2,it:[2,4,5]},
{n:'Dämmerstadt',k:'town',b:'night',w:40,h:28,dir:'N',bl:['heal','shop','gym','house','house','house'],gym:7},
{n:'Sternenpfad',k:'route',b:'night',w:34,h:50,dir:'N',enc:[[129,.5],[131,.5],[121,2],[54,4],[28,3],[35,2],[48,3]],lv:[42,45],tr:3,it:[2,4,5]},
{n:'Himmelsspitze',k:'route',b:'sky',w:30,h:54,dir:'N',pw:1,enc:[[117,2],[85,2],[35,3],[42,3],[54,3]],lv:[44,48],tr:0,it:[2,2,4,5]},
{n:'Wächterhalle',k:'town',b:'sky',w:40,h:28,dir:null,bl:['heal','shop','hall']}];

const GYMS=[
{n:'Maiva',ti:'Wächterin der Wurzeln',t:1,bio:'forest',team:[[24,8],[38,10]],badge:'Wurzelsiegel',pre:['Der Wald spricht nicht mehr mit mir. Seit Wochen.','Zeig mir, ob du zuhören kannst.'],post:['Du hörst genau hin. Das ist selten.','Nimm das Wurzelsiegel. Und pass auf den Wald auf.']},
{n:'Taro',ti:'Wächter der Gezeiten',t:3,bio:'beach',team:[[22,13],[46,14],[52,15]],badge:'Gezeitensiegel',pre:['Das Meer kommt und geht. So ist das mit allem.','Mal sehen, ob du das aushältst.'],post:['Ha! Du schwimmst nicht gegen die Welle. Du reitest sie.','Das Gezeitensiegel gehört dir.']},
{n:'Brena',ti:'Wächterin der Glut',t:2,bio:'volcano',team:[[26,19],[48,20],[3,21]],badge:'Glutsiegel',pre:['Feuer zerstört nicht nur. Es wärmt auch.','Aber heute brennt es!'],post:['Du hast Feuer in dir. Gutes Feuer.','Hier, das Glutsiegel.']},
{n:'Okan',ti:'Wächter des Steins',t:5,bio:'desert',team:[[19,24],[50,25],[44,26]],badge:'Felssiegel',pre:['Ein Stein hat Zeit. Ich auch.','Du nicht. Fang an.'],post:['Du bist stur wie ein Fels. Das mag ich.','Nimm das Felssiegel.']},
{n:'Sibyl',ti:'Wächterin des Nebels',t:10,bio:'swamp',team:[[14,29],[40,30],[24,31]],badge:'Nebelsiegel',pre:['Ich habe dich im Nebel kommen sehen.','Gift ist nur eine Frage der Menge. Wie Trauer.'],post:['Hör zu, Kind. Nyxarok ist nicht böse.','Es ist die Pause zwischen den Tönen. Ohne Pause gibt es kein Lied.','Vael will die Pause für immer. Das ist der Fehler.','Nimm das Nebelsiegel.']},
{n:'Fenn',ti:'Wächter der Stürme',t:7,bio:'mountain',team:[[42,34],[11,35],[17,36]],badge:'Sturmsiegel',pre:['Hier oben hört man alles. Auch das, was fehlt.','Los, bevor der Wind dreht!'],post:['Du stehst fest, auch im Sturm.','Das Sturmsiegel ist deins.']},
{n:'Ylva',ti:'Wächterin des Frosts',t:6,bio:'snow',team:[[31,39],[33,40],[42,40],[54,41]],badge:'Frostsiegel',pre:['Vael ist mein Bruder.','Er war der sanfteste Mensch, den ich kannte. Genau deshalb ist er gefährlich.','Er glaubt, er rettet uns. Zeig mir, dass du ihn aufhalten kannst.'],post:['Gut. Sehr gut.','Wenn du ihn triffst: Sag ihm, dass Lumi ihn nie verlassen hat.','Nimm das Frostsiegel.']},
{n:'Corvin',ti:'Wächter der Dämmerung',t:8,bio:'night',team:[[28,44],[48,45],[40,45],[54,46]],badge:'Dämmersiegel',pre:['Ich war früher im Orden. Ich weiß, wie verlockend Stille ist.','Kein Schmerz. Kein Verlust. Kein Lärm im Kopf.','Aber auch kein Lachen. Kämpf!'],post:['Du trägst viel. Und du gehst trotzdem weiter.','Das Dämmersiegel. Der Weg zur Himmelsspitze ist frei.']},
{n:'Prof. Linde',ti:'Erste Wächterin',t:9,bio:'sky',team:[[11,55],[19,55],[28,56],[52,56],[24,56],[35,58]],badge:'Krone des Urlieds',pre:['Überrascht? Ich war nicht immer Professorin.','Ich habe dich losgeschickt, weil ich selbst zu feige war.','Jetzt will ich das Lied hören, das du unterwegs gelernt hast.'],post:['Das war das schönste Lied, das ich je gehört habe.','Du bist jetzt Hüter des Urlieds.']}];

const TRN=[['Wanderer','Jonas'],['Forscherin','Mila'],['Camper','Ben'],['Läuferin','Sara'],['Angler','Ole'],['Sammlerin','Ida'],['Kletterer','Timo'],['Zeichnerin','Lea'],['Koch','Emil'],['Tänzerin','Nora'],['Bauer','Karl'],['Pilotin','Ava'],['Mönch','Tashi'],['Sängerin','Rosa']];
const TRL=['Unsere Blicke haben sich getroffen. Also kämpfen wir!','Du siehst stark aus. Zeig mal!','Halt! Mein Team will sich bewegen.','Ein Kampf vertreibt die Stille. Los!','Ich übe für die Wächter. Du auch?'];
const HOUSE=['Früher hat mein Animo jeden Morgen gesungen. Jetzt summt es nur noch leise.','Mein Opa sagt: Wer gut zuhört, braucht keine Karte.','Setz dich ruhig. Draußen ist die Welt laut genug.','Der Orden der Stille war hier. Sie waren höflich. Das war das Unheimliche.','Hast du schon den Animodex gefüllt? Jedes Animo hat seinen eigenen Ton.','Typen sind wichtig! Flut löscht Glut. Glut verbrennt Flora. Flora trinkt Flut.','Im hohen Gras leben wilde Animos. Schwäche sie erst, dann wirf die Kapsel.'];
