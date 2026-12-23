'use strict';
// ===== Story von Animora =====
// Thema: Ohne Stille gibt es kein Lied. Ohne Abschied keine Bindung.

// Kiras Starter ist immer stark gegen deinen: du 0 -> sie 3, du 3 -> sie 6, du 6 -> sie 0
const stKiraMon = () => [3, 6, 0][G.f.st || 0];
const stSiegel = () => { let n = 0; for (let i = 0; i < 8; i++) if (G.f['b' + i]) n++; return n; };
const stName = () => G.name || 'du';

const STORY = {
 intro: [
  'Am Anfang war ein Lied.',
  'Aus jedem Ton wurde ein Wesen. Wir nennen sie Animos. Jedes trägt bis heute seinen Ton in sich.',
  'Wo Menschen und Animos zusammenleben, klingt das Lied weiter. In den Wäldern, am Meer, in jedem Herzschlag.',
  'Doch seit einiger Zeit wird die Welt leiser. Vögel verstummen. Echos bleiben aus.',
  'Niemand weiß genau, warum. Oder niemand will es sagen.',
  'Heute ist ein besonderer Tag. In Lindhain wartet Prof. Linde vor ihrem Labor. Auf dich.'
 ],

 // ---------- 0 Lindhain ----------
 0: () => [
  { at: 'bld:lab', pal: PAL.linde, name: 'Prof. Linde', fn: async () => {
    if (!G.f.starter) {
     await talk('Prof. Linde', [
      'Da bist du ja, ' + stName() + '. Ich habe schon gedacht, du hast es dir anders überlegt.',
      'Hörst du das? Nichts. Früher haben hier morgens hundert Vögel gesungen.',
      'Ich forsche seit Jahren an den Tönen der Animos. Und sie werden leiser. Jeden Monat ein bisschen.',
      'Ich bin zu alt, um selbst loszuziehen. Aber du nicht.',
      'Such dir einen Partner aus. Er wird dich begleiten. Und du ihn.'
     ]);
     const w = await askMon('Welches Animo nimmst du?', [0, 3, 6]);
     const art = [0, 3, 6][w];
     await giveMon(art, 5);
     G.f.starter = 1; G.f.st = w;
     await talk('Prof. Linde', [
      ['Moosel ist geduldig. Es wächst langsam, aber es gibt nie auf.',
       'Glimmko ist mutig. Pass auf, dass es sich nicht verbrennt. Und du dich auch nicht.',
       'Tropfli ist verspielt. Es lacht viel. Das kann man heute gut gebrauchen.'][w],
      'Und das hier brauchst du auch noch.'
     ]);
     await give(3, 5);
     await give(0, 3);
     await talk('Prof. Linde', [
      'Im hohen Gras leben wilde Animos. Schwäche sie im Kampf, dann wirf eine Fangkapsel.',
      'Mit der roten Taste sprichst du mit Leuten. Im Menü findest du dein Team, deine Taschen und das Speichern.',
      'Speichere oft. Die Welt da draußen ist größer, als sie aussieht.',
      'Kira wartet am Ortsausgang. Sie hat ihr Animo schon seit gestern. Sie platzt fast vor Ungeduld.'
     ]);
     save();
     return;
    }
    const n = stSiegel();
    if (n == 0) await say('Die Wächterin Maiva wohnt in Farnstadt, im Norden hinter dem Wiesenpfad. Fang dort an.', 'Prof. Linde');
    else if (n < 3) await say('Schon ' + n + ' Siegel? Gut. Hör unterwegs genau hin. Was fehlt, sagt oft mehr als das, was da ist.', 'Prof. Linde');
    else if (n < 6) await say('Ich habe von dem Orden gehört. Ich hätte dir früher etwas sagen sollen. Wir sehen uns in Glutfels.', 'Prof. Linde');
    else if (n < 8) await say('Du bist so weit gekommen. Ich bin stolz auf dich. Und ich habe ein bisschen Angst.', 'Prof. Linde');
    else await say('Alle acht Siegel. Dann ist es Zeit. Geh zur Himmelsspitze. Ich komme nach.', 'Prof. Linde');
  } },
  { at: 'bld:home', pal: PAL.mom, name: 'Mama', fn: async () => {
    healAll();
    const t = G.f.end ? 'Du bist zurück. Komm her. Du darfst auch mal nur ausruhen. Dein Team ist wieder fit.'
     : G.f.starter ? 'Iss noch was, bevor du gehst. So. Dein Team ist wieder fit. Und vergiss nicht, anzurufen.'
     : 'Prof. Linde wartet am Labor auf dich. Ich glaube, heute wird ein großer Tag.';
    await say(t, 'Mama');
  } },
  { at: 'gate:next', pal: PAL.kira, name: 'Kira', hide: () => G.f.kira0, fn: async () => {
    if (!G.f.starter) {
     await talk('Kira', ['Hey, ' + stName() + '! Du hast noch gar kein Animo?', 'Los, geh zu Prof. Linde ins Labor. Ich warte hier. Aber nicht ewig!']);
     return;
    }
    await talk('Kira', [
     'Endlich! Ich stehe hier seit Stunden. Na gut, seit zehn Minuten.',
     'Wir haben uns früher immer um alles gestritten. Weißt du noch? Dann lass uns das richtig machen.',
     'Unser erster Kampf. Ich gebe nicht nach. Du auch nicht, okay?'
    ]);
    const r = await fight({ name: 'Kira', pal: PAL.kira, team: [[stKiraMon(), G.f.kn0 ? 2 : 3, [0]]] }); // nur Rempler: der erste Kampf muss mit jedem Partner zu gewinnen sein
    if (r == 'lose') { G.f.kn0 = 1; await talk('Kira', ['He, nicht traurig sein! Wir üben nur.', 'Komm, gleich noch mal. Ich passe diesmal besser auf.']); return; }
    G.f.kira0 = 1;
    await talk('Kira', [
     'Mist! Na gut. Du warst besser. Diesmal.',
     'Weißt du, ich habe noch ein Animo. Ein kleines Knabbs. Es heißt Pip. Es schläft immer in meiner Kapuze.',
     'Ich hab es gefunden, als ich sechs war. Es ist mein bester Freund. Na ja, neben dir.',
     'Wir sehen uns unterwegs! Und dann gewinne ich!'
    ]);
  } }
 ],

 // ---------- 1 Wiesenpfad ----------
 1: () => [
  { at: 'side:0.3', pal: npal(11), name: 'Gärtnerin', lines: ['Wenn das Gras raschelt, ist ein Animo darin. Geh ruhig rein. Die meisten sind nur neugierig.'] }
 ],

 // ---------- 2 Farnstadt ----------
 2: () => [
  { at: 'side:0.3', pal: npal(21), name: 'Förster', lines: ['Der Wald hat nachts immer gesungen. Seit einem Monat ist er still.', 'Man gewöhnt sich daran. Das ist das Schlimme.'] },
  { at: 'side:0.6', pal: npal(22), name: 'Mädchen', lines: ['Maiva ist die Wächterin hier. Sie nimmt Flora-Animos. Glut hilft gegen sie!'] },
  { at: 'side:0.85', pal: npal(23), name: 'Alter Mann', lines: ['Leute in grauen Mänteln sind in den Flüsterwald gegangen. Sie haben kein einziges Wort gesagt.'] }
 ],

 // ---------- 3 Flüsterwald ----------
 3: () => [
  { at: 'side:0.4', pal: PAL.ord, name: 'Novize', tr: { key: 's3a', name: 'Novize Alrik', team: [[14, 6], [28, 7]],
    pre: ['Psst. Leise. Du störst.', 'Der Wald gibt uns gerade seinen Ton. Er tut nicht weh. Versprochen.'],
    post: 'Du bist laut. Aber laut ist nicht dasselbe wie stark.', gone: true } },
  { at: 'gate:next', pal: PAL.ord, name: 'Novizin', tr: { key: 's3b', name: 'Novizin Senna', team: [[28, 7], [54, 8]],
    pre: ['Der Orden der Stille sammelt nur, was sowieso verklingt.', 'Warum hältst du so fest daran?'],
    post: 'Das war ein schöner Kampf. Ich hasse es, dass er schön war.', gone: true,
    after: async () => {
     await talk('Novizin Senna', [
      'Du verstehst es noch nicht. Aber Meister Vael wird es dir erklären.',
      'Er ist der freundlichste Mensch, den ich kenne. Er hat mich aufgenommen, als ich niemanden hatte.',
      'Er sagt: Wer nichts mehr hört, muss auch nichts mehr vermissen.'
     ]);
    } } }
 ],

 // ---------- 4 Kieselhafen ----------
 4: () => [
  { at: 'bld:heal', pal: PAL.kira, name: 'Kira', hide: () => G.f.b3, lines: [
    'Oh. Hi. Ich war gerade drin. Im Ruhehaus.',
    'Pip ist krank. Es frisst nicht mehr. Es knabbert nicht mal mehr an meinen Schnürsenkeln.',
    'Die Pflegerin sagt, es ist müde. Nur müde. Das wird schon wieder.',
    'Ist doch egal. Ich trainiere einfach weiter. Pip will bestimmt, dass ich gewinne.',
    'Guck nicht so. Mir geht es gut. Wirklich.'
   ] },
  { at: 'side:0.35', pal: npal(41), name: 'Fischer', lines: ['Die Wellen rauschen noch. Aber die Muscheln singen nicht mehr. Früher hat man das Meer darin gehört.'] },
  { at: 'side:0.7', pal: npal(42), name: 'Matrosin', lines: ['Taro ist Wächter der Gezeiten. Flut-Animos. Mit Volt oder Flora hast du gute Karten.'] }
 ],

 // ---------- 5 Salzküste ----------
 5: () => [
  { at: 'side:0.5', pal: npal(51), name: 'Muschelsammler', lines: ['Hinter der Küste liegt die Echogrotte. Ruf mal hinein. Sie antwortet immer.', 'Na ja. Sie hat immer geantwortet.'] }
 ],

 // ---------- 6 Echogrotte ----------
 6: () => [
  { at: 'gate:next', pal: PAL.nera, name: 'Nera', tr: { key: 's6n', name: 'Stimmbrecherin Nera', team: [[28, 15], [40, 15], [48, 16]],
    pre: ['Ich bin Nera, Stimmbrecherin des Ordens.', 'Diese Grotte hat zu lange nachgehallt. Jedes Wort kam zurück. Jeder Schrei.', 'Ich erlöse sie davon.'],
    post: 'Du kämpfst, als hättest du noch nie etwas verloren. Warte ab.', gone: true,
    after: async () => {
     await talk('Nera', [
      'Zu spät. Den Ton der Grotte habe ich schon genommen.',
      'Ruf ruhig. Niemand antwortet mehr.'
     ]);
     await say('Du rufst in die Grotte hinein. Dein Ruf verschwindet einfach. Kein Echo.', '');
    } } }
 ],

 // ---------- 7 Glutfels ----------
 7: () => [
  { at: 'bld:heal', pal: PAL.linde, name: 'Prof. Linde', lines: [
    'Ich musste dich sehen. Ich schulde dir die Wahrheit.',
    'Meister Vael. Ich kenne ihn. Vor zwanzig Jahren haben wir zusammen geforscht.',
    'Wir wollten das Urlied aufzeichnen. Den Ton unter allen Tönen. Wir waren jung und so sicher.',
    'Vael hatte ein Lumi. Ein kleines Licht, das immer bei ihm war. Es hat ihm beim Versuch geholfen.',
    'Dann kam der Bruch. Ein Riss im Klang. Lumi wurde hineingezogen. Es war einfach weg.',
    'Ich habe den Versuch geleitet. Ich habe die Warnzeichen gesehen. Und ich habe weitergemacht.',
    'Danach bin ich gegangen. Ich habe Vael allein gelassen. Mit seiner Trauer.',
    'Was er jetzt tut, ist auch meine Schuld. Bitte. Halte ihn auf. Aber tu ihm nicht weh.'
   ] },
  { at: 'side:0.3', pal: npal(71), name: 'Schmied', lines: ['Brena nimmt Glut-Animos. Flut löscht Feuer. Fels hält auch einiges aus.'] },
  { at: 'side:0.7', pal: npal(72), name: 'Junge', lines: ['Der Berg hat immer gegrummelt. Jetzt nicht mehr. Mama sagt, das ist gut. Ich finde es gruselig.'] }
 ],

 // ---------- 8 Aschenpfad ----------
 8: () => [
  { at: 'side:0.6', pal: npal(81), name: 'Wanderin', lines: ['Asche ist warm, auch wenn das Feuer weg ist. Mein Vater sagte, mit Erinnerungen ist es genauso.'] }
 ],

 // ---------- 9 Dünenmark ----------
 9: () => [
  { at: 'side:0.3', pal: npal(91), name: 'Händler', lines: ['Der Sand hat früher gesungen, wenn der Wind darüberging. Heute klingt er nur noch nach Sand.'] },
  { at: 'side:0.7', pal: npal(92), name: 'Karawanenführerin', lines: ['Okan ist Wächter des Steins. Flora und Flut brechen Fels. Und nimm Tränke mit in die Wüste!'] }
 ],

 // ---------- 10 Sonnenwüste ----------
 10: () => [
  { at: 'gate:next', pal: PAL.kira, name: 'Kira', hide: () => G.f.kira1, fn: async () => {
    if (!G.f.kira1s) {
     await talk('Kira', [
      '...' ,
      'Hallo, ' + stName() + '.',
      'Pip ist tot. Vor elf Tagen. Es ist einfach eingeschlafen. In meiner Kapuze.',
      'Ich habe es noch eine Stunde getragen. Ich wollte nicht merken, dass es nicht mehr atmet.',
      'Sieh mich nicht so an. Ich habe es verstanden. Endlich.',
      'Wenn man nie liebt, verliert man nie. So einfach ist das.',
      'Meister Vael hat mir zugehört. Als Einziger. Er hat nicht gesagt, dass es wieder gut wird.',
      'Ja. Das sind die Farben des Ordens. Du musst mir nichts dazu sagen.'
     ]);
     G.f.kira1s = 1;
    } else await say('Du bist zurück. Dann bringen wir es zu Ende.', 'Kira');
    const r = await fight({ name: 'Kira', pal: PAL.kira, team: [[stKiraMon(), 24], [11, 23], [54, 23]] });
    if (r == 'lose') return;
    G.f.kira1 = 1;
    await talk('Kira', ['...', 'Das ändert nichts.', 'Geh einfach weiter.']);
  } }
 ],

 // ---------- 11 Nebelmoor ----------
 11: () => [
  { at: 'side:0.3', pal: npal(111), name: 'Kräuterfrau', lines: ['Im Nebel hört man normalerweise alles doppelt so laut. Jetzt hört man gar nichts mehr.'] },
  { at: 'side:0.7', pal: npal(112), name: 'Junge', lines: ['Sibyl nimmt Gift-Animos. Ich habe immer Heilkraut dabei. Du solltest das auch.'] }
 ],

 // ---------- 12 Irrlichtsumpf ----------
 12: () => [
  { at: 'gate:next', pal: PAL.dorn, name: 'Dorn', tr: { key: 's12d', name: 'Stimmbrecher Dorn', team: [[40, 29], [48, 29], [28, 30]],
    pre: ['Ach. Der Held. Ich habe von dir gehört.', 'Ich bin Dorn. Ich nehme Töne weg. Das ist mein Beruf. Klingt schlimmer, als es ist.', 'Oder genauso schlimm. Ich denke nicht mehr so viel darüber nach.'],
    post: 'Hm. Gut gekämpft. Ist mir eigentlich egal. Ist mir hoffentlich egal.', gone: true,
    after: async () => {
     await talk('Dorn', [
      'Weißt du, warum ich beim Orden bin? Weil ich müde bin. Von allem.',
      'Vael verspricht Ruhe. Ob er recht hat? Keine Ahnung. Aber es ist das Einzige, was mir jemand verspricht.'
     ]);
    } } }
 ],

 // ---------- 13 Sturmhöh ----------
 13: () => [
  { at: 'side:0.3', pal: npal(131), name: 'Bergführer', lines: ['Hier oben hört man den Wind in den Felsen pfeifen. Wenigstens das hat uns der Orden gelassen.'] },
  { at: 'side:0.7', pal: npal(132), name: 'Pilotin', lines: ['Fenn ist Wächter der Stürme. Volt und Fels sind gut gegen Wind. Frost auch.'] }
 ],

 // ---------- 14 Donnerpass ----------
 14: () => [
  { at: 'side:0.5', pal: PAL.ord, name: 'Novize', tr: { key: 's14a', name: 'Novize Bram', team: [[42, 33], [54, 33]],
    pre: ['Der Donner ist zu laut. Er erschreckt die Kinder.', 'Wir nehmen ihn weg. Wir tun das für euch.'],
    post: 'Ich habe nie gefragt, ob die Kinder den Donner vielleicht mögen.', gone: true } }
 ],

 // ---------- 15 Frostheim ----------
 15: () => [
  { at: 'side:0.3', pal: npal(151), name: 'Eisfischer', lines: ['Unsere Wächterin Ylva lächelt selten. Seit ihr Bruder zum Orden ging, gar nicht mehr.'] },
  { at: 'side:0.7', pal: npal(152), name: 'Mädchen', lines: ['Schnee schluckt Geräusche. Aber nicht so. Die Stille jetzt ist anders. Sie ist leer.'] }
 ],

 // ---------- 16 Firnfeld ----------
 16: () => [
  { at: 'side:0.5', pal: npal(161), name: 'Bergsteiger', lines: ['Die Kristallhöhle vorne ist glatt wie ein Spiegel. Wer rutscht, rutscht bis zur nächsten Wand.'] }
 ],

 // ---------- 17 Kristallhöhle ----------
 17: () => [
  { at: 'gate:next', pal: PAL.nera, name: 'Nera', tr: { key: 's17n', name: 'Stimmbrecherin Nera', team: [[28, 40], [40, 40], [48, 41], [31, 41]],
    pre: ['Du schon wieder. Natürlich.', 'In diesen Kristallen schläft ein Ton, so klar wie Glas. Ich soll ihn holen.', 'Ich ... soll.'],
    post: 'Warum fühlt sich das an, als hätte ich gewonnen?', gone: true,
    after: async () => {
     await talk('Nera', [
      'Ich hatte eine Schwester. Sie hat immer gesungen. Laut und falsch.',
      'Der Orden hat mir versprochen, dass ich sie nicht mehr vermisse. Aber ich will sie vermissen.',
      'Geh. Bevor ich es mir anders überlege.'
     ]);
    } } }
 ],

 // ---------- 18 Dämmerstadt ----------
 18: () => [
  { at: 'bld:heal', pal: PAL.linde, name: 'Prof. Linde', lines: [
    'Du bist so weit. Hinter Dämmerstadt liegt der Sternenpfad. Dann die Himmelsspitze.',
    'Dort will Vael Nyxarok wecken. Die Stille selbst.',
    'Geh vor. Ich komme nach. Diesmal laufe ich nicht weg.'
   ] },
  { at: 'side:0.3', pal: npal(181), name: 'Laternenwärter', lines: ['Corvin war früher im Orden. Er ist zurückgekommen. Es geht also. Man kann zurückkommen.'] },
  { at: 'side:0.7', pal: npal(182), name: 'Nachteule', lines: ['Hier ist es immer Abend. Man lernt, dass Dunkelheit nicht das Ende ist. Nur eine Pause.'] }
 ],

 // ---------- 19 Sternenpfad ----------
 19: () => [
  { at: 'side:0.3', pal: PAL.ord, name: 'Novizin', tr: { key: 's19a', name: 'Novizin Liv', team: [[54, 43], [28, 44], [48, 44]],
    pre: ['Die Sterne hier summen. Wusstest du das?', 'Bald nicht mehr. Bald ist Ruhe. Für immer.'],
    post: 'Ich höre sie noch. Die Sterne. Ich wollte sie gar nicht hergeben.', gone: true } },
  { at: 'side:0.7', pal: PAL.ord, name: 'Novize', tr: { key: 's19b', name: 'Novize Kasimir', team: [[40, 44], [42, 44], [35, 45]],
    pre: ['Meister Vael ist schon oben. Niemand kommt mehr an uns vorbei.'],
    post: 'Dann geh. Vielleicht hört er auf dich. Auf uns hört er nicht mehr.', gone: true } }
 ],

 // ---------- 20 Himmelsspitze (Finale) ----------
 20: () => [
  { at: 'path:0.22', pal: PAL.dorn, name: 'Dorn', tr: { key: 's20d', name: 'Stimmbrecher Dorn', team: [[40, 46], [48, 46], [28, 47], [19, 47]],
    pre: ['Da bist du. Ich habe gehofft, dass du kommst. Komisch, oder?', 'Ich muss es trotzdem versuchen. Das bin ich ihm schuldig.'],
    post: 'Gut. Gut. Dann ist es entschieden.', gone: true,
    after: async () => {
     await talk('Dorn', [
      'Ich bin froh, dass ich verloren habe. Sag es niemandem.',
      'Geh weiter. Und hol uns da raus. Alle.'
     ]);
    } } },

  { at: 'path:0.42', pal: PAL.kira, name: 'Kira', hide: () => G.f.kira2, fn: async () => {
    if (!G.f.kira2s) {
     await talk('Kira', [
      'Ich wusste, dass du kommst. Du warst immer schon so. Stur.',
      'Vael ist gleich da oben. Gleich ist alles still. Kein Schmerz mehr. Für niemanden.',
      'Ich lasse dich nicht vorbei. Ich kann nicht. Sonst war alles umsonst.'
     ]);
     G.f.kira2s = 1;
    } else await say('Noch einmal. Ich gebe nicht nach.', 'Kira');
    const r = await fight({ name: 'Kira', pal: PAL.kira, team: [[stKiraMon(), 46], [11, 45], [54, 44], [35, 44]] });
    if (r == 'lose') return;
    G.f.kira2 = 1;
    await talk('Kira', [
     'Pipa ... komm zurück. Gut gemacht.',
     '...',
     'Ich habe dem Lumi einen Namen gegeben. Heimlich. Pipa. Wie Pip.',
     'Ich habe es jeden Abend gefüttert. Ich habe ihm Lieder vorgesummt. Gegen die Regeln des Ordens.',
     'Ich wollte nie wieder etwas liebhaben. Und dann habe ich es einfach getan. Ohne es zu merken.',
     'Wenn das so ist ... dann hat Vael nicht recht. Dann kann man es gar nicht abstellen.',
     'Es tut so weh, ' + stName() + '. Und es ist trotzdem richtig.',
     'Warte. Lass mich dein Team heilen. Das ist das Mindeste.'
    ]);
    healAll();
    await say('Dein Team ist wieder fit. Geh. Hol ihn zurück. Bitte.', 'Kira');
  } },

  { at: 'path:0.66', pal: PAL.vael, name: 'Meister Vael', hide: () => G.f.end, fn: async () => {
    if (!G.f.vael) {
     await talk('Meister Vael', [
      'Ah. Du bist ' + stName() + '. Setz dich doch. Der Ausblick ist schön. Und so ruhig.',
      'Ich weiß, warum du hier bist. Ich bin dir nicht böse.',
      'Ich hatte einmal ein Lumi. Es war so klein, dass es in meine Hand passte. Es leuchtete, wenn ich lachte.',
      'Vor zwanzig Jahren riss das Urlied auf. Lumi wurde hineingezogen. Ich hielt es fest. Und dann nicht mehr.',
      'Seitdem höre ich jeden Ton der Welt. Und in jedem fehlt seiner.',
      'Kannst du dir vorstellen, wie laut das ist? Zwanzig Jahre lang?',
      'Nyxarok schläft hier oben. Die Stille. Wenn es erwacht, hört niemand mehr etwas. Vermisst niemand mehr etwas.',
      'Kein Kind wird je wieder so weinen wie Kira. Ist das nicht gut?',
      'Du siehst das anders. Das ist in Ordnung. Dann zeig es mir.'
     ]);
     const r = await fight({ name: 'Meister Vael', pal: PAL.vael, team: [[28, 49], [31, 49], [54, 50], [40, 49], [42, 50]] });
     if (r == 'lose') return;
     G.f.vael = 1;
     await talk('Meister Vael', [
      'Du bist stark. Stärker, als ich je war.',
      'Aber es ändert nichts. Der Schmerz bleibt, ob ich gewinne oder nicht.',
      'Verzeih mir.'
     ]);
    } else {
     await say('Du bist zurückgekommen. Es tut mir leid. Ich kann nicht mehr aufhören.', 'Meister Vael');
    }
    // Nyxarok erwacht
    await say('Nyxarok. Wach auf. Nimm alles.', 'Meister Vael');
    silence(true);
    await say('...', '');
    await say('Kein Wind.', '');
    await say('Kein Herzschlag.', '');
    await say('Nichts.', '');
    const r2 = await fight({ wild: 1, norun: 1, team: [[56, 52]] });
    if (r2 == 'lose') return;
    // Auflösung
    await say('Ein Ton. Ganz leise. Dann ein zweiter. Ein Licht steigt aus der Stille auf.', '');
    await say('Aeonir. Der erste Ton des Urlieds. Es kreist einmal über der Spitze und verschwindet in den Wolken.', '');
    await talk('Prof. Linde', [
     'Vael! ' + stName() + '! Ich bin da. Ich bin diesmal da.',
     'Vael, hör hin. Hör in die Stille. Was hörst du?'
    ]);
    await talk('Meister Vael', [
     '...',
     'Das ist ... Lumi.',
     'Ganz leise. Aber es ist da. Es war die ganze Zeit da.'
    ]);
    await talk('Prof. Linde', [
     'Die Stille hat Lumis Ton nie ausgelöscht. Sie hat ihn aufbewahrt. Wie eine Pause zwischen zwei Tönen.',
     'Du hast nie zugehört, Vael. Du hast nur gezählt, was fehlt.'
    ]);
    if (G.f.b6) {
     await talk(stName(), [
      'Ylva hat mir etwas für dich mitgegeben. Sie sagt: Lumi hat dich nie verlassen.'
     ]);
     await say('Ylva ... sie hat immer noch an mich gedacht?', 'Meister Vael');
    }
    await talk('Meister Vael', [
     'Ich wollte die Welt vor dem Schmerz retten. Dabei wollte ich nur mich selbst retten.',
     'Ich gebe auf. Nicht, weil ich verloren habe. Sondern weil ich es endlich gehört habe.'
    ]);
    silence(false);
    await say('Die Töne kehren zurück. Wind. Vögel. Irgendwo tief unten ein Echo.', '');
    await talk('Kira', [
     'Ich bleibe noch ein bisschen bei ihm. Und Pipa auch.',
     'Er sollte heute nicht allein sein. Niemand sollte das.',
     'Danke, ' + stName() + '. Geh schon. Die Wächterhalle wartet auf dich.'
    ]);
    await say('Ich bringe die beiden nach unten. Wir sehen uns in der Wächterhalle. Ich habe dort noch etwas vor.', 'Prof. Linde');
    G.f.end = 1;
    healAll();
    save();
  } },

  { at: 'side:0.9', pal: PAL.linde, name: 'Aeonir', hide: () => !G.f.end || G.f.aeo, fn: async () => {
    await say('Hier hängt eine Spur aus Licht in der Luft. Sie summt leise. Es klingt wie der Anfang von etwas.', '');
    const r = await fight({ wild: 1, norun: 1, team: [[57, 55]] });
    if (r == 'win' || r == 'catch') G.f.aeo = 1;
  } }
 ],

 // ---------- 21 Wächterhalle ----------
 21: () => [
  { at: 'side:0.3', pal: npal(211), name: 'Hallendiener', lines: ['In der Halle wartet die Erste Wächterin. Niemand hat sie je gesehen. Nur wer alle Siegel trägt, darf hinein.'] },
  { at: 'side:0.7', pal: npal(212), name: 'Alte Frau', lines: ['Hörst du das? Die Welt klingt wieder. Ich bin so alt und ich habe trotzdem geweint.'] }
 ],

 credits: [
  'Prof. Linde legte die Krone ab und ging zurück nach Lindhain. Diesmal blieb sie, wo man sie braucht.',
  'Meister Vael zog zu seiner Schwester Ylva nach Frostheim. Er redet nicht viel. Aber er hört jetzt zu.',
  'Manchmal sitzt er abends draußen und schweigt. Es ist kein leeres Schweigen mehr.',
  'Den Orden der Stille gibt es nicht mehr. Nera singt wieder. Laut und falsch. Dorn schläft endlich durch.',
  'Kira reist mit Pipa durch die Welt. In ihrer Kapuze ist wieder etwas, das darin schläft.',
  'Pip hat sie nicht vergessen. Sie hat aufgehört, es zu versuchen.',
  'Ohne Stille gibt es kein Lied. Ohne Abschied keine Bindung.',
  'Am Anfang war ein Lied. Und es klingt weiter. In dir.',
  'Danke fürs Spielen.'
 ]
};
