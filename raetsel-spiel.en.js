/* Rätselrad – ein eigenes Rate-Spiel auf dem Rummelplatz.
   Rad drehen, Mitlaute raten, Selbstlaute kaufen, den Begriff lösen – allein gegen zwei Computer-Mitspieler
   oder zu zweit/zu dritt an einem Gerät. Wenn die Computer dran sind, darf man jederzeit „🙋 Ich weiß es!“ rufen.
   Die gewonnenen Taler bauen einen eigenen Rummelplatz auf (Buden, Karussell, Riesenrad …) – der kann nie verloren gehen.
   Alle Rätsel sind selbst geschrieben, alles wird im Spiel gezeichnet, nichts geht ins Internet.
   Start: window.RaetselRad.start(platz, { speicher, heim, onNext }) */
(function () {
'use strict';

var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
var SCHRIFT = 'ui-rounded,"Nunito","Segoe UI",system-ui,sans-serif';
var SPALTEN = 12, ZEILEN = 4;
var VOKALE = 'AEIOU';
var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
var VOKALPREIS = 250;
/* Spanische Fassung: Á, É, Í, Ó, Ú, Ü zählen beim Raten als A, E, I, O, U – auf der Tafel steht der Akzent trotzdem */
var SPRACHE = String((typeof document !== 'undefined' && document.documentElement && document.documentElement.lang) || 'de').slice(0, 2);
var GRUND = SPRACHE === 'es' ? { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U' } : {};
function grund(c) { return GRUND[c] || c; }

/* ================= Die Rätsel (alle selbst geschrieben) ================= */
var KATS = [
  { k: 'Proverb', s: '📜', l: [
    'Early to bed, early to rise', 'He who laughs last laughs best', 'Practice makes perfect', 'The first step is the hardest',
    'All’s well that ends well', 'The truth will out', 'The apple doesn’t fall far from the tree', 'Too many cooks spoil the broth',
    'No pain, no gain', 'Silence is golden', 'Use it or lose it', 'Time will tell',
    'Patience is a virtue', 'Slow and steady wins the race', 'Barking dogs seldom bite', 'The early bird catches the worm',
    'Clothes make the man', 'Still waters run deep', 'Hope springs eternal', 'A problem shared is a problem halved',
    'The more the merrier', 'Haste makes waste', 'Persistence pays off', 'When in Rome, do as the Romans do',
    'Laughter is the best medicine', 'When it rains, it pours', 'The way to a man’s heart is through his stomach',
    'You can’t teach an old dog new tricks', 'Two heads are better than one', 'Opposites attract',
    'The proof of the pudding is in the eating', 'In for a penny, in for a pound', 'Time is money', 'Old habits die hard',
    'Absence makes the heart grow fonder', 'Don’t count your chickens', 'The devil takes the hindmost',
    'Every cloud has a silver lining', 'Time heals all wounds', 'Better late than never', 'A new broom sweeps clean', 'Third time’s the charm',
    'Easy come, easy go', 'Every little bit helps', 'Out of sight, out of mind', 'Expect the unexpected',
    'Honesty is the best policy', 'No time like the present', 'Birds of a feather flock together',
    'Out of the mouths of babes', 'All that glitters is not gold', 'Pride comes before a fall', 'Seek and you shall find',
    'Actions speak louder than words', 'Necessity is the mother of invention', 'All roads lead to Rome', 'Nothing ventured, nothing gained',
    'Rome wasn’t built in a day', 'Discretion is the better part of valor', 'You reap what you sow',
    'Curiosity killed the cat', 'Life is what you make it', 'Brevity is the soul of wit', 'Better safe than sorry',
    'First come, first served', 'Cleanliness is next to godliness', 'April showers bring May flowers',
    'A fool and his money are soon parted', 'Live and learn', 'Good things come to those who wait'] },
  { k: 'Idiom', s: '💬', l: [
    'Blind as a bat', 'Hit the nail on the head', 'Put your foot in your mouth', 'Pull someone’s leg',
    'Buy a pig in a poke', 'Dodged a bullet', 'Paint the town red', 'Smooth sailing', 'Barking up the wrong tree',
    'Bury your head in the sand', 'Get up on the wrong side of the bed', 'Beat around the bush', 'On cloud nine',
    'Don’t make a mountain out of a molehill', 'Turn a blind eye', 'Not playing with a full deck', 'Break a leg',
    'Keep your fingers crossed', 'Thick as thieves', 'Bend over backwards', 'Read someone the riot act',
    'Not my cup of tea', 'Play hooky', 'Give the green light', 'Live high on the hog', 'Put on the back burner',
    'Kick the bucket', 'Sick and tired', 'Use a sledgehammer to crack a nut', 'Cast pearls before swine',
    'Call a spade a spade', 'Have your cake and eat it too', 'Tell it like it is', 'Living the dream',
    'Get a taste of your own medicine', 'Can’t see the forest for the trees', 'Get on someone’s nerves', 'Running on empty',
    'Living under a rock', 'All for nothing', 'Two peas in a pod', 'Joined at the hip',
    'Well, I’ll be a monkey’s uncle', 'Burn the midnight oil', 'Run like the wind', 'Go to the dogs',
    'It’s all Greek to me', 'The bee’s knees', 'Hold water'] },
  { k: 'Place', s: '🗺️', l: [
    'Statue of Liberty', 'Mount Rushmore', 'Golden Gate Bridge', 'Lake Tahoe', 'Yellowstone', 'Hawaii', 'Great Plains', 'Rocky Mountains',
    'Times Square', 'Eiffel Tower', 'Leaning Tower of Pisa', 'Colosseum', 'Big Ben', 'Tower Bridge', 'Venice', 'Key West', 'Great Lakes',
    'Central Park', 'Matterhorn', 'Acropolis', 'Pyramids of Giza', 'Great Wall of China', 'Niagara Falls', 'Grand Canyon',
    'Cape Town', 'Rio de Janeiro', 'Martha’s Vineyard', 'Alcatraz', 'Pikes Peak', 'Lincoln Memorial',
    'Colonial Williamsburg', 'Hollywood Walk of Fame', 'Everglades', 'Napa Valley', 'White Cliffs of Dover',
    'Cape Cod', 'Canada', 'Greece', 'Norway', 'Copenhagen', 'Amsterdam', 'Budapest', 'Stockholm', 'Prague',
    'Mississippi River', 'The Alps'] },
  { k: 'Food & Drink', s: '🍲', l: [
    'Hash browns', 'Apple pie', 'Pot roast', 'Meatloaf and gravy', 'Collard greens', 'Clam chowder', 'Spaghetti and meatballs',
    'Mashed potatoes', 'Corned beef', 'Bagel with cream cheese', 'Mac and cheese', 'Ravioli', 'Split pea soup', 'Chili con carne',
    'Cinnamon rolls', 'Birthday cake', 'Cheesecake', 'Strawberry shortcake', 'Rice pudding', 'Sunny-side up',
    'Eggs Benedict', 'Tuna salad', 'Burger and fries', 'Fried chicken', 'Barbecue ribs', 'Pancakes',
    'Green bean casserole', 'Brownies', 'Gingerbread', 'Fruitcake', 'Sugar cookies', 'Hot apple cider', 'Hot chocolate',
    'Lemonade', 'Milk and cookies', 'Iced tea', 'Strawberries and cream', 'Hot dog with mustard', 'Grilled cheese',
    'Peanut butter and jelly', 'Bacon and eggs', 'Chicken noodle soup', 'Potato salad', 'Pumpkin pie', 'Caramel apples', 'Cotton candy'] },
  { k: 'Animals', s: '🐾', l: [
    'Squirrel', 'Hedgehog', 'Mole', 'Jackrabbit', 'Robin redbreast', 'Stork', 'Ladybug', 'Earthworm', 'Dachshund', 'German shepherd',
    'Goldfish', 'Bunny rabbit', 'Elephant', 'Giraffe', 'Rhinoceros', 'Hippopotamus', 'Alligator', 'Penguin', 'Polar bear', 'Kangaroo', 'Zebra',
    'Parrot', 'Flamingo', 'Dolphin', 'Sea lion', 'Walrus', 'Barn owl', 'Woodpecker', 'Blue jay', 'Red fox', 'White-tailed deer', 'Raccoon', 'Badger',
    'Tree frog', 'Praying mantis', 'Fire ant', 'Bumblebee', 'Dragonfly', 'Lightning bug', 'Cows in the pasture', 'A bald eagle in its nest'] },
  { k: 'Home & Garden', s: '🏠', l: [
    'Garden gnome', 'Lawn mower', 'Watering can', 'Lawn chair', 'Clothesline', 'Ironing board', 'Vacuum cleaner', 'Coffee pot',
    'Grandfather clock', 'Rocking chair', 'Fireplace', 'Window box', 'Mailbox', 'Welcome mat', 'Hammock', 'Wheelbarrow', 'Birdhouse',
    'Greenhouse', 'Herb garden', 'Sewing machine', 'Knitting needles', 'Ball of yarn', 'Tablecloth', 'White picket fence', 'Christmas tree',
    'String lights', 'Patchwork quilt', 'Pillowcase', 'Hot water bottle', 'Fuzzy slippers', 'Umbrella', 'Laundry basket', 'Rolling pin',
    'Wooden spoon', 'Egg beater', 'Oven mitt', 'Cookie jar', 'Bread box', 'Salt shaker'] },
  { k: 'Occupation', s: '👷', l: [
    'Mail carrier', 'Baker', 'Butcher', 'Hairdresser', 'Firefighter', 'Police officer', 'Midwife', 'Veterinarian', 'Dentist',
    'Pharmacist', 'Teacher', 'Gardener', 'Farmer', 'Carpenter', 'Bricklayer', 'Roofer', 'Electrician', 'Plumber', 'Mechanic',
    'Bus driver', 'Train engineer', 'Ship captain', 'Waiter', 'Pastry chef', 'Seamstress', 'Watchmaker', 'Jeweler', 'Photographer',
    'Librarian', 'Magician', 'Park ranger', 'Fisherman', 'Beekeeper', 'Winemaker', 'Cowboy'] },
  { k: 'Storybook', s: '🧚', l: [
    'Little Red Riding Hood', 'Hansel and Gretel', 'Sleeping Beauty', 'Cinderella', 'Rapunzel', 'Mother Goose', 'The Frog Prince',
    'Puss in Boots', 'Jack and the Beanstalk', 'The Three Little Pigs', 'Goldilocks and the Three Bears', 'The Little Match Girl',
    'The Ugly Duckling', 'The Little Mermaid', 'The Emperor’s New Clothes', 'Thumbelina', 'The Princess and the Pea',
    'Snow White and the Seven Dwarfs', 'The Gingerbread Man', 'The Golden Goose', 'Tom Thumb', 'The Tortoise and the Hare', 'The Twelve Dancing Princesses',
    'Beauty and the Beast', 'The Wild Swans', 'Paul Bunyan', 'Peter Rabbit', 'Aladdin', 'Pinocchio', 'Rip Van Winkle'] },
  { k: 'Song', s: '🎵', l: [
    'Twinkle, Twinkle, Little Star', 'Yankee Doodle', 'Mary Had a Little Lamb', 'Pop Goes the Weasel',
    'Itsy Bitsy Spider', 'Hush, Little Baby', 'Rock-a-bye Baby', 'America the Beautiful',
    'Home on the Range', 'Oh, Susanna', 'Oh, My Darling, Clementine', 'Auld Lang Syne',
    'I’ve Been Working on the Railroad', 'Silent Night', 'O Christmas Tree', 'Jingle Bells',
    'Deck the Halls', 'Joy to the World', 'Hark! The Herald Angels Sing', 'O Come, All Ye Faithful',
    'Away in a Manger', 'Jolly Old Saint Nicholas', 'The First Noel', 'Are You Sleeping?', 'Baa, Baa, Black Sheep',
    'Old MacDonald Had a Farm', 'Three Blind Mice', 'The Farmer in the Dell', 'London Bridge Is Falling Down',
    'Amazing Grace', 'The Bear Went Over the Mountain', 'When the Saints Go Marching In', 'Brahms’ Lullaby',
    'Row, Row, Row Your Boat', 'Greensleeves', 'My Bonnie Lies over the Ocean'] },
  { k: 'Holidays & Customs', s: '🎉', l: [
    'Thanksgiving dinner', 'Saint Patrick’s Day', 'Christmas Eve', 'Opening presents', 'Fourth of July fireworks', 'New Year’s resolution', 'Happy New Year',
    'Mardi Gras', 'Memorial Day', 'Trick or treat', 'Easter egg hunt', 'Easter Bunny', 'Labor Day weekend', 'Maypole dance', 'Prom night', 'Mother’s Day',
    'Backyard barbecue', 'County fair', 'Pumpkin carving', 'Oktoberfest', 'Halloween', 'Costume party', 'Carnival', 'Bachelor party',
    'Golden anniversary', 'Blow out the candles', 'Baby shower', 'Graduation day', 'Back to school', 'First day of school', 'Housewarming party',
    'The Three Wise Men', 'Christmas carolers', 'Valentine’s Day'] },
  { k: 'Nature & Weather', s: '🌦️', l: [
    'Rainbow', 'Thunderstorm', 'Snowflake', 'Red sky at night', 'Morning dew', 'Black ice', 'Evening star', 'Full moon', 'Milky Way',
    'Northern lights', 'Waterfall', 'Dandelion', 'Sunflower', 'Field of daisies', 'Cherry blossoms', 'Fall foliage', 'Pine cone',
    'Picking berries', 'A walk in the woods', 'Snowman', 'Going sledding', 'Icicles', 'Heat wave', 'Cloudburst',
    'Calm before the storm', 'Hurricane', 'Ebb and flow', 'Partly cloudy', 'Dog days of summer', 'Cold snap', 'First frost'] },
  { k: 'Sports & Hobbies', s: '⚽', l: [
    'Baseball', 'Home run', 'Super Bowl', 'Mini golf', 'Crossword puzzle', 'Snakes and Ladders', 'Gin rummy', 'Poker night',
    'Rolling the dice', 'Checkers', 'Tic-tac-toe', 'Riding a bike', 'Road trip', 'Water park', 'Square dancing', 'Ballroom dancing', 'Aerobics', 'Fishing trip', 'Cross-stitch',
    'Photo album', 'Stamp collecting', 'Bingo night', 'Sightseeing', 'Bus tour', 'Cruise ship', 'Camping', 'Bowling league',
    'Game of chess', 'Jigsaw puzzle', 'Swimming pool'] },
  { k: 'Blast from the Past', s: '🧸', l: [
    'Rotary phone', 'Phone booth', 'Vinyl record', 'Cassette tape', 'Eight-track tape', 'Rabbit ears', 'Slide projector', 'Clipping coupons', 'Milkman',
    'Potbelly stove', 'Washboard', 'Clawfoot tub', 'Marbles', 'Double Dutch', 'Hopscotch', 'Autograph book', 'Fountain pen', 'Chalkboard',
    'Inkwell', 'Jukebox', 'Lava lamp', 'Drive-in movie', 'Soda fountain', 'TV dinner', 'Poodle skirt', 'Beehive hairdo', 'Hair rollers',
    'Silver dollar', 'Five and dime', 'Penny candy', 'Piggy bank', 'Typewriter', 'Root cellar', 'Dollhouse', 'Roller skates', 'Banana seat bike',
    'Black and white TV', 'Saturday morning cartoons', 'Sock hop'] }
];
/* flache Liste aller Rätsel: { id, k (Index der Sorte), t (Text) } */
var RAETSEL = [];
KATS.forEach(function (K, ki) { K.l.forEach(function (t) { RAETSEL.push({ id: RAETSEL.length, k: ki, t: t }); }); });

/* Text auf die Tafel bringen: Großbuchstaben (ß wird SS), Zeilen zu höchstens 12 Feldern */
function gross(t) { return t.toUpperCase(); }
function istBuchstabe(c) { return ABC.indexOf(c) >= 0; }
function istVokal(c) { return VOKALE.indexOf(c) >= 0; }
function umbrechen(t) {
  var w = gross(t).split(' '), z = [], cur = '';
  for (var i = 0; i < w.length; i++) {
    if (w[i].length > SPALTEN) return null;
    if (!cur) cur = w[i];
    else if (cur.length + 1 + w[i].length <= SPALTEN) cur += ' ' + w[i];
    else { z.push(cur); cur = w[i]; }
  }
  if (cur) z.push(cur);
  return z.length <= ZEILEN ? z : null;
}
/* Felder der Tafel: 4 Zeilen × 12 Spalten, Text mittig. Jedes Feld: { c: Zeichen | '' , b: istBuchstabe } */
function tafelFelder(t) {
  var z = umbrechen(t) || [gross(t).slice(0, SPALTEN)], f = [], oben = Math.floor((ZEILEN - z.length) / 2);
  for (var r = 0; r < ZEILEN; r++) {
    var zeile = z[r - oben] || '', links = Math.floor((SPALTEN - zeile.length) / 2);
    for (var s = 0; s < SPALTEN; s++) {
      var c = (s >= links && s < links + zeile.length) ? zeile[s - links] : '', g = grund(c);
      f.push({ c: c === ' ' ? '' : g, b: istBuchstabe(g) });
      if (g !== c) f[f.length - 1].z = c;   /* nur Spanisch: Buchstabe mit Akzent zum Anzeigen */
    }
  }
  return f;
}
function pruefeAlleRaetsel() {   /* nur für die Testseite: welche Rätsel passen nicht auf die Tafel? */
  var schlecht = [];
  RAETSEL.forEach(function (r) {
    if (!umbrechen(r.t)) schlecht.push(r.t);
    gross(r.t).split('').forEach(function (c) { if (c !== ' ' && !istBuchstabe(grund(c)) &&',.!?-’\''.indexOf(c) < 0) schlecht.push(r.t + ' [' + c + ']'); });
  });
  return schlecht;
}

/* ================= Das Rad ================= */
/* Zahl = Taler je gefundenem Mitlaut. 'P' = Pleite (Rundengeld weg, nächster), 'Z' = Pause (nächster), 'K' = Glücksklee (ein Fehlversuch frei) */
var RAD = [300, 'K', 500, 250, 'P', 400, 200, 600, 150, 350, 'Z', 700, 250, 1500, 300, 'P', 450, 200, 800, 350, 250, 500, 150, 1000];
var RADFARBEN = ['#e8453c', '#f6b93b', '#3c8ce7', '#2fb36d', '#f07d2e', '#d94f9e', '#8a5ad6', '#18a7b5'];

/* ================= Die Mitspieler ================= */
var CPUS = [
  { name: 'Granny Grace', sym: '👵', farbe: '#d94f9e', sprueche: { dreh: ['Well, let’s give it a spin!', 'Here we go!', 'I’ll try my luck.'], treffer: ['There we go!', 'Just like old times!', 'I’m on a roll.'], daneben: ['Oh, fiddlesticks.', 'Well, that was a dud.', 'If only I’d …'], pleite: ['Oh my stars!', 'Oh dear, my coins!'], loesen: ['I think I know it!', 'Oh, I know this one!'] } },
  { name: 'Captain Cal', sym: '🧔', farbe: '#3c8ce7', sprueche: { dreh: ['Cast off!', 'Full speed ahead!', 'Hoist the sails!'], treffer: ['Ahoy, bull’s-eye!', 'Knew it!', 'Shipshape!'], daneben: ['Blast, no wind.', 'Missed, barnacles!', 'Oh well.'], pleite: ['Shipwrecked!', 'All overboard!'], loesen: ['Got it!', 'Land ho – I’ll solve!'] } },
  { name: 'Aunt Lottie', sym: '👩‍🦰', farbe: '#2fb36d', sprueche: { dreh: ['Let’s get to it!', 'My turn!'], treffer: ['Lovely!', 'Ha, called it!'], daneben: ['Too bad.', 'Well, I never.'], pleite: ['Oh no!', 'This can’t be happening!'], loesen: ['Now I know it!'] } }
];
var MENSCHEN_SYM = ['🙂', '😊', '😎'];
var MENSCHEN_FARBE = ['#f07d2e', '#8a5ad6', '#18a7b5'];
/* Mitlaute nach Häufigkeit im Deutschen – so raten die Computer */
var HAEUFIG = 'TNSHRDLCMWFGYPBVKJXQZ';
var VHAEUFIG = 'EAOIU';

/* ================= Der Rummelplatz ================= */
/* Jeder Festplatz hat 10 Sachen. x,y = Platz im Bild (Bild 640 × 300), g = Größe, art = Zeichenweise */
var PLAETZE = [
  { name: 'Village Fair', sym: '🌾', himmel: ['#f6a65a', '#f9d38c'], boden: '#7fb65a', dinge: [
    ['lampions', '🏮', 'Paper lanterns'], ['bude', '🍭', 'Cotton candy'], ['bude', '🎯', 'Can toss'], ['bude', '🎈', 'Balloons'],
    ['zelt', '🍻', 'Party tent'], ['karussell', '🎠', 'Carousel'], ['bude', '🚂', 'Kiddie train'], ['figur', '🤡', 'Clown'],
    ['riesenrad', '🎡', 'Ferris wheel'], ['feuerwerk', '🎆', 'Fireworks']] },
  { name: 'Carnival', die: true, sym: '🎪', himmel: ['#2b2a6b', '#6b3f8f'], boden: '#8b8478', dinge: [
    ['lampions', '💡', 'Arch of lights'], ['bude', '🍿', 'Popcorn'], ['bude', '🎟️', 'Raffle booth'], ['bude', '🧸', 'Plush toy stand'],
    ['bude', '🍬', 'Candy stand'], ['karussell', '🚗', 'Bumper cars'], ['bude', '👻', 'Ghost train'], ['figur', '🎢', 'Roller coaster'],
    ['riesenrad', '🎡', 'Ferris wheel'], ['feuerwerk', '🎆', 'Fireworks']] },
  { name: 'Christmas Market', sym: '🎄', himmel: ['#1d2b5a', '#3d5a8f'], boden: '#e9eef5', schnee: true, dinge: [
    ['lampions', '⭐', 'Star lights'], ['bude', '☕', 'Hot cider stand'], ['bude', '🥨', 'Pretzel stand'], ['bude', '🍪', 'Christmas cookies'],
    ['figur', '🎄', 'Giant Christmas tree'], ['karussell', '🎠', 'Carousel'], ['bude', '⛸️', 'Ice rink'], ['figur', '🎅', 'Santa Claus'],
    ['riesenrad', '🎡', 'Ferris wheel'], ['feuerwerk', '✨', 'Light show']] },
  { name: 'Harbor Festival', sym: '⚓', himmel: ['#6fb3e8', '#bfe3f7'], boden: '#c9b48a', wasser: true, dinge: [
    ['lampions', '🚩', 'Pennant flags'], ['bude', '🐟', 'Fish sandwiches'], ['bude', '🦀', 'Crab shack'], ['bude', '🎺', 'Brass band'],
    ['zelt', '⚓', 'Harbor stage'], ['karussell', '⛵', 'Sailboat ride'], ['figur', '🚤', 'Speedboat'], ['figur', '🚢', 'Steamboat'],
    ['riesenrad', '🎡', 'Ferris wheel'], ['feuerwerk', '🎆', 'Fireworks']] },
  { name: 'State Fair', sym: '🎏', himmel: ['#1f2f6b', '#7a4a9a'], boden: '#9a8f7c', dinge: [
    ['lampions', '🎏', 'Flags'], ['bude', '🥨', 'Giant pretzels'], ['bude', '🍗', 'Chicken grill'], ['bude', '🎯', 'Shooting gallery'],
    ['zelt', '🎪', 'Party tent'], ['karussell', '🎠', 'Swing ride'], ['figur', '🎢', 'Loop coaster'], ['bude', '🍫', 'Chocolate fruit'],
    ['riesenrad', '🎡', 'Ferris wheel'], ['feuerwerk', '🎇', 'Fireworks finale']] }
];
var DINGPREIS = [600, 1200, 2000, 3000, 4200, 5600, 7200, 9000, 11000, 14000];
function platzInfo(n) { return PLAETZE[n % PLAETZE.length]; }
function zumPlatz(n) { return (platzInfo(n).die ? 'to the ' : 'to the ') + platzName(n); }
function aufDemPlatz(n) { return (platzInfo(n).die ? 'the ' : 'the ') + platzName(n); }
function platzName(n) { var P = platzInfo(n), j = Math.floor(n / PLAETZE.length); return P.name + (j ? ' (#' + (j + 1) + ')' : ''); }
function dingPreis(n, i) { return Math.round(DINGPREIS[i] * Math.pow(1.25, Math.min(n, 8)) / 100) * 100; }   /* jeder Platz etwas teurer, aber nie zäh */

/* ================= Kleine Helfer ================= */
function fmt(x) { return Math.round(x).toLocaleString('en-US'); }
function zufall(a) { return a[Math.floor(Math.random() * a.length)]; }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function heute() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

function neuerStand() {
  return {
    v: 1, taler: 0, verdient: 0, platz: 0, gekauft: [], benutzt: [],
    zahlen: { spiele: 0, siege: 0, geloest: 0, raetsel: 0, mitgeraten: 0 },
    einst: { ton: true, wackeln: true, tempo: 'normal', laenge: 3, stufe: 'normal', modus: 'solo', namen: ['Player 1', 'Player 2', 'Player 3'] },
    lauf: null, gesehen: {}, kurz: ''
  };
}
function ergaenzen(S) {
  var N = neuerStand();
  for (var k in N) if (S[k] === undefined) S[k] = N[k];
  for (k in N.zahlen) if (S.zahlen[k] === undefined) S.zahlen[k] = 0;
  for (k in N.einst) if (S.einst[k] === undefined) S.einst[k] = N.einst[k];
  return S;
}

/* ================= Aussehen ================= */
var CSS = [
'.rr{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;font-family:' + SCHRIFT + ';color:#fff;background:linear-gradient(180deg,#2b1d4e 0%,#47286a 60%,#5a2f6e 100%);-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
'.rr *{box-sizing:border-box}',
'.rr [hidden]{display:none!important}',
'.rr button{font-family:inherit}',
'.rr-kopf{display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(0,0,0,.28);flex:none;min-height:52px}',
'.rr-titel{flex:1;min-width:0;line-height:1.15}',
'.rr-titel b{display:block;font-size:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.rr-titel small{display:block;font-size:14px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.rr-k{border:0;border-radius:14px;padding:8px 14px;min-height:46px;font-size:17px;font-weight:800;background:#fff8ec;color:#3b2410;box-shadow:0 4px 0 rgba(0,0,0,.3);display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;position:relative;line-height:1.15}',
'.rr-k:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.3)}',
'.rr-k[disabled]{opacity:.42;cursor:default;transform:none}',
'.rr .rr-aus{opacity:.45}',
'.rr .rr-gruen{background:#3fae4f;color:#fff}',
'.rr .rr-gelb{background:#ffc93c;color:#3b2410}',
'.rr .rr-blau{background:#3c8ce7;color:#fff}',
'.rr .rr-rot{background:#e8453c;color:#fff}',
'.rr-k.rr-punkt::after{content:"";position:absolute;top:5px;right:5px;width:12px;height:12px;border-radius:50%;background:#e8453c;border:2px solid #fff}',
'.rr-seite{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}',
'.rr-seite[hidden]{display:none}',
'.rr-rummelbox{flex:1;min-height:150px;position:relative;cursor:pointer}',
'.rr-rummelbox canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
'.rr-menuunten{flex:none;padding:10px 12px 14px;display:flex;flex-direction:column;gap:10px;background:rgba(0,0,0,.25)}',
'.rr-stand{font-size:16px;font-weight:700;text-align:center;line-height:1.3}',
'.rr-mk{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
'.rr-mk .rr-k{min-height:62px;font-size:18px}',
'.rr-mk .rr-breit{grid-column:1/-1;min-height:70px;font-size:22px}',
'.rr-quer .rr-menue{flex-direction:row}',
'.rr-quer .rr-menuunten{width:min(42%,440px);justify-content:center}',
'.rr-quer .rr-mk{grid-template-columns:1fr}',
'.rr-spiel{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto minmax(90px,1fr) auto;grid-template-areas:"tafel" "zeile" "leute" "rad" "steuer";gap:6px;padding:6px 8px 8px}',
'.rr-quer .rr-spiel{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);grid-template-areas:"tafel leute" "tafel zeile" "steuer rad";column-gap:12px}',
'.rr-tafel{grid-area:tafel;justify-self:center;align-self:start;background:linear-gradient(#7a4a26,#5e381b);border-radius:12px;padding:6px;display:grid;grid-template-columns:repeat(12,var(--fw,26px));grid-auto-rows:var(--fh,32px);gap:3px;box-shadow:0 4px 0 rgba(0,0,0,.35),inset 0 0 0 2px rgba(255,220,150,.35)}',
'.rr-f{border-radius:5px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:var(--ff,20px);color:#3b2410;line-height:1}',
'.rr-f.rr-leer{background:rgba(0,0,0,.18)}',
'.rr-f.rr-zu,.rr-f.rr-auf{background:#fff3d6;box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}',
'.rr-f.rr-zeichen{background:transparent;color:#ffe9b0}',
'.rr-f.rr-rein{animation:rrRein .35s ease both}',
'@keyframes rrRein{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}',
'.rr-f.rr-neu{animation:rrNeu .6s ease}',
'@keyframes rrNeu{0%{background:#3c8ce7;color:#fff;transform:rotateX(90deg)}40%{background:#3c8ce7;color:#fff;transform:rotateX(0)}100%{background:#fff3d6}}',
'.rr-f.rr-ein{color:#2a6fd0}',
'.rr-f.rr-cursor{box-shadow:inset 0 0 0 3px #ffb300;background:#fffbe8}',
'.rr-tafel.rr-falsch{animation:rrWackel .5s}',
'@keyframes rrWackel{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-5px)}80%{transform:translateX(5px)}}',
'.rr-tafel.rr-geloest .rr-f.rr-auf{background:#ffe27a}',
'.rr-zeile{grid-area:zeile;display:flex;align-items:center;gap:8px;min-height:40px}',
'.rr-kat{flex:none;background:#ffc93c;color:#3b2410;font-weight:900;border-radius:999px;padding:5px 12px;font-size:15px;white-space:nowrap}',
'.rr-meldung{flex:1;min-width:0;font-size:16px;font-weight:700;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
'.rr-leute{grid-area:leute;display:flex;gap:6px}',
'.rr-p{flex:1;min-width:0;display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.13);border-radius:12px;padding:5px 7px;border:2px solid transparent}',
'.rr-p.rr-dran{background:#fff8ec;color:#3b2410;border-color:#ffc93c;box-shadow:0 0 0 3px rgba(255,201,60,.45)}',
'.rr-p i{font-style:normal;font-size:26px;line-height:1;flex:none}',
'.rr-p div{min-width:0;line-height:1.15}',
'.rr-p b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:14px;line-height:1.1;overflow:hidden;overflow-wrap:anywhere}',
'.rr-p span{display:block;font-size:15px;font-weight:900;white-space:nowrap}',
'.rr-p small{display:block;font-size:12px;opacity:.8;white-space:nowrap}',
'.rr-p.rr-plus span{animation:rrPlus .7s}',
'@keyframes rrPlus{0%{transform:scale(1)}40%{transform:scale(1.25);color:#2fb36d}100%{transform:scale(1)}}',
'.rr-radbox{grid-area:rad;position:relative;min-height:0}',
'.rr-radbox canvas{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:pointer}',
'.rr-steuer{grid-area:steuer;display:flex;flex-direction:column;gap:6px;justify-content:flex-end;min-height:0}',
'.rr-tasten-an:not(.rr-quer) .rr-spiel{grid-template-rows:auto auto auto minmax(0,1fr);grid-template-areas:"tafel" "zeile" "leute" "steuer"}',
'.rr-tasten-an:not(.rr-quer) .rr-radbox{display:none}',
'.rr-akt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}',
'.rr-akt .rr-k{flex-direction:column;gap:2px;min-height:64px;font-size:16px;padding:6px 4px}',
'.rr-akt .rr-k i{font-style:normal;font-size:24px;line-height:1}',
'.rr-akt .rr-k small{font-size:12px;font-weight:700;opacity:.85}',
'.rr-akt .rr-dreh{grid-column:1/-1;flex-direction:row;gap:10px;font-size:22px;min-height:68px}',
'.rr-akt .rr-dreh i{font-size:30px}',
'.rr-tkopf{display:flex;align-items:center;gap:8px;min-height:36px}',
'.rr-tkopf span{flex:1;min-width:0;font-weight:800;font-size:16px;line-height:1.15}',
'.rr-tkopf .rr-k{min-height:38px;padding:4px 12px;font-size:15px;flex:none}',
'.rr-tasten{display:flex;flex-direction:column;gap:5px}',
'.rr-tr{display:flex;gap:5px;justify-content:center}',
'.rr-t{flex:1;max-width:58px;height:var(--th,40px);border:0;border-radius:9px;background:#fff8ec;color:#3b2410;font-size:20px;font-weight:900;box-shadow:0 3px 0 rgba(0,0,0,.3);cursor:pointer;padding:0}',
'.rr-t.rr-v{background:#d6e7ff}',
'.rr-t:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(0,0,0,.3)}',
'.rr-t[disabled]{opacity:.22;cursor:default;transform:none}',
'.rr-t.rr-breitt{flex:1.7;max-width:104px;font-size:17px}',
'.rr-warten{display:flex;flex-direction:column;gap:8px;justify-content:center}',
'.rr-warten .rr-k{min-height:72px;font-size:22px}',
'.rr-warten small{text-align:center;font-size:15px;opacity:.9;line-height:1.3}',
'.rr-ov{position:absolute;inset:0;background:rgba(20,10,35,.62);display:flex;align-items:center;justify-content:center;z-index:20;padding:10px}',
'.rr-ov[hidden]{display:none}',
'.rr-box{background:#fff8ec;color:#3b2410;border-radius:20px;padding:18px 18px 16px;width:min(470px,100%);max-height:100%;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.4);animation:rrAuf .25s ease}',
'@keyframes rrAuf{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}',
'.rr-box h2{margin:0 0 10px;font-size:23px;line-height:1.2}',
'.rr-box h3{margin:8px 0 6px;font-size:17px}',
'.rr-box p{margin:0 0 12px;font-size:17px;line-height:1.4}',
'.rr-box p small{font-size:14px;opacity:.8}',
'.rr-box > .rr-k{width:100%;margin-top:8px;min-height:54px;font-size:18px}',
'.rr-hilfe{margin:0 0 10px;padding:0;list-style:none;display:grid;gap:8px}',
'.rr-hilfe li{font-size:16px;line-height:1.35;background:#fff;border-radius:12px;padding:8px 10px}',
'.rr-wahl{display:grid;gap:8px;margin-bottom:6px}',
'.rr-wahl button{border:3px solid #e8d8bd;background:#fff;border-radius:14px;padding:9px 12px;text-align:left;font-size:17px;font-weight:800;color:#3b2410;cursor:pointer;display:flex;gap:10px;align-items:center;line-height:1.2}',
'.rr-wahl button i{font-style:normal;font-size:28px;flex:none}',
'.rr-wahl button small{display:block;font-weight:600;font-size:14px;opacity:.8}',
'.rr-wahl button.rr-an{border-color:#3fae4f;background:#eaf8ec}',
'.rr-wahl.rr-zwei{grid-template-columns:1fr 1fr}',
'.rr-wahl.rr-drei{grid-template-columns:1fr 1fr 1fr}',
'.rr-wahl.rr-drei button,.rr-wahl.rr-zwei button{flex-direction:column;text-align:center;gap:2px;padding:8px 4px}',
'.rr-namen{display:grid;gap:6px;margin-bottom:6px}',
'.rr-namen label{display:flex;align-items:center;gap:8px;font-size:22px}',
'.rr-namen input{font:inherit;font-size:17px;padding:9px 12px;border-radius:12px;border:2px solid #e8d8bd;width:100%;min-width:0;-webkit-user-select:text;user-select:text}',
'.rr-loesung{background:#5e381b;color:#ffe27a;border-radius:14px;padding:12px;font-size:22px;font-weight:900;text-align:center;margin-bottom:12px;line-height:1.25}',
'.rr-liste{display:grid;gap:8px}',
'.rr-ding{display:flex;align-items:center;gap:10px;background:#fff;border-radius:14px;padding:8px 10px;border:2px solid #efe2c9}',
'.rr-ding i{font-style:normal;font-size:32px;flex:none;width:40px;text-align:center}',
'.rr-ding div{flex:1;min-width:0;line-height:1.2}',
'.rr-ding b{display:block;font-size:17px}',
'.rr-ding small{display:block;font-size:14px;opacity:.75}',
'.rr-ding .rr-k{min-height:46px;font-size:16px;flex:none;padding:6px 12px}',
'.rr-ding.rr-hat{opacity:.6}',
'.rr-podest{display:grid;gap:6px;margin-bottom:12px}',
'.rr-podest div{display:flex;align-items:center;gap:10px;background:#fff;border-radius:12px;padding:8px 10px;font-size:17px;font-weight:800}',
'.rr-podest div i{font-style:normal;font-size:26px}',
'.rr-podest div span{margin-left:auto;white-space:nowrap}',
'.rr-podest div.rr-erster{background:#fff1b8;border:2px solid #ffc93c}',
'.rr-zahlen{display:grid;gap:6px;margin-bottom:8px}',
'.rr-zahlen div{display:flex;justify-content:space-between;gap:10px;background:#fff;border-radius:10px;padding:8px 12px;font-size:16px}',
'.rr-toast{position:absolute;left:50%;top:62px;transform:translateX(-50%);background:#fff8ec;color:#3b2410;font-weight:800;font-size:17px;padding:10px 16px;border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:15;pointer-events:none;opacity:0;transition:opacity .3s;width:max-content;max-width:90%;text-align:center}',
'.rr-toast.rr-zeig{opacity:1}',
'.rr-schmal .rr-p{padding:4px 5px;gap:4px}',
'.rr-schmal .rr-p i{font-size:21px}',
'.rr-schmal .rr-p b{font-size:13px}',
'.rr-schmal .rr-p span{font-size:14px}',
'.rr-schmal .rr-kat{font-size:13px;padding:4px 9px}',
'.rr-schmal .rr-meldung{font-size:15px}',
'.rr-schmal .rr-tkopf span{font-size:15px}',
'.rr-kurz .rr-p small{display:none}',
'.rr-kurz .rr-zeile{min-height:34px}',
'.rr-kurz .rr-akt .rr-k{min-height:54px}',
'.rr-kurz .rr-akt .rr-dreh{min-height:56px}',
'.rr-kurz .rr-kopf{min-height:46px;padding:4px 8px}',
'.rr-kurz .rr-kopf .rr-k{min-height:40px}',
'.rr-quer.rr-kurz .rr-tkopf{min-height:30px}',
'.rr-quer.rr-kurz .rr-tkopf .rr-k{min-height:30px;padding:2px 10px}',
'.rr-quer.rr-kurz .rr-akt .rr-k{min-height:46px}',
'.rr-quer.rr-kurz .rr-akt .rr-dreh{min-height:48px}',
'.rr-quer.rr-kurz .rr-warten .rr-k{min-height:54px}',
'.rr-quer.rr-kurz .rr-mk .rr-k{min-height:48px}',
'.rr-quer.rr-kurz .rr-mk .rr-breit{min-height:54px}',
'.rr-mk .rr-k small{font-size:14px;font-weight:700;opacity:.9}',
'.rr-mk .rr-breit{flex-direction:column;gap:0}',
'.rr-quer.rr-quer-eng .rr-spiel{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}',
'.rr-quer.rr-quer-hoch .rr-spiel{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr);grid-template-areas:"tafel tafel" "leute rad" "zeile rad" "steuer rad"}',
'.rr-spiel{width:100%;max-width:1280px;margin:0 auto}',
'.rr-quer-eng .rr-p{padding:4px 5px;gap:4px}',
'.rr-quer-eng .rr-p i{font-size:21px}',
'.rr-quer-eng .rr-p b{font-size:13px}',
'.rr-quer-eng .rr-kat{font-size:13px;padding:4px 9px}',
'.rr-quer-eng .rr-meldung{font-size:15px}',
'.rr-box.rr-still{animation:none}'
].join('\n');

/* ================= Der Rummelplatz (Zeichnung, Bild 640 × 300) ================= */
var RVW = 640, RVH = 300;
var SLOT = [null, [70, 232], [172, 240], [562, 234], [300, 214], [420, 248], [248, 266], [606, 272], [520, 118], null];
var BUDENFARBEN = [['#e8453c', '#fff4e0'], ['#3c8ce7', '#fff4e0'], ['#2fb36d', '#fff8d0'], ['#d94f9e', '#fff4e0'], ['#f07d2e', '#fff4e0']];
var LEUTE = ['🚶', '🚶‍♀️', '🧒', '👵', '👴', '👫', '🧍', '🚶‍♂️'];
var STERNE = []; (function () { var s = 7; function r() { s = (s * 9301 + 49297) % 233280; return s / 233280; } for (var i = 0; i < 45; i++) STERNE.push([r() * RVW, r() * 150, 0.6 + r() * 1.3, r() * 6]); })();
function emoji(x, sym, cx, cy, size) { x.font = Math.round(size) + 'px ' + EMO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(sym, cx, cy); }   /* deckende Farbe: sonst wird das Bild so durchsichtig wie die letzte Malfarbe */
function kreis(x, cx, cy, r, farbe) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = farbe; x.fill(); }
function ellipse(x, cx, cy, rx, ry, farbe) { x.beginPath(); x.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); x.fillStyle = farbe; x.fill(); }

function zeichneBude(x, cx, by, sym, f) {
  var w = 76, h = 58, n = 6, sw = w / n, k;
  x.fillStyle = '#7a4a26'; x.fillRect(cx - w / 2 + 4, by - h, w - 8, h);
  x.fillStyle = '#fff3d6'; x.fillRect(cx - w / 2 + 9, by - h + 16, w - 18, h - 34);
  for (k = 0; k < n; k++) {
    x.fillStyle = k % 2 ? f[1] : f[0]; x.beginPath();
    x.moveTo(cx - w / 2 + k * sw, by - h - 6); x.lineTo(cx - w / 2 + (k + 1) * sw, by - h - 6); x.lineTo(cx - w / 2 + (k + 1) * sw, by - h + 9);
    x.arc(cx - w / 2 + (k + 0.5) * sw, by - h + 9, sw / 2, 0, Math.PI); x.closePath(); x.fill();
  }
  x.fillStyle = f[0]; x.fillRect(cx - w / 2, by - 20, w, 20);
  x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(cx - w / 2, by - 20, w, 4);
  emoji(x, sym, cx, by - 30, 26);
}
function zeichneZelt(x, cx, by, sym) {
  var w = 150, h = 58, k;
  for (k = 0; k < 10; k++) { x.fillStyle = k % 2 ? '#fff4e0' : '#e8453c'; x.fillRect(cx - w / 2 + k * w / 10, by - h, w / 10 + 0.6, h); }
  for (k = 0; k < 8; k++) {
    x.beginPath(); x.moveTo(cx, by - h - 62);
    x.lineTo(cx - w / 2 - 8 + k * (w + 16) / 8, by - h); x.lineTo(cx - w / 2 - 8 + (k + 1) * (w + 16) / 8, by - h); x.closePath();
    x.fillStyle = k % 2 ? '#fff4e0' : '#c0392b'; x.fill();
  }
  x.strokeStyle = '#5e381b'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, by - h - 62); x.lineTo(cx, by - h - 84); x.stroke();
  x.fillStyle = '#ffc93c'; x.beginPath(); x.moveTo(cx, by - h - 84); x.lineTo(cx + 18, by - h - 78); x.lineTo(cx, by - h - 72); x.closePath(); x.fill();
  x.fillStyle = '#3b2410'; x.beginPath(); x.moveTo(cx - 17, by); x.lineTo(cx - 17, by - 26); x.arc(cx, by - 26, 17, Math.PI, 0); x.lineTo(cx + 17, by); x.closePath(); x.fill();
  emoji(x, sym, cx, by - h - 22, 28);
}
function zeichneKarussell(x, cx, by, sym, t) {
  var k, dinge = [];
  ellipse(x, cx, by, 62, 12, '#7a4a26'); ellipse(x, cx, by - 4, 60, 10, '#ffd46b');
  x.fillStyle = '#ffe9b0'; x.fillRect(cx - 3, by - 76, 6, 72);
  for (k = 0; k < 4; k++) { var a = t * 1.2 + k * Math.PI / 2; dinge.push([a, Math.sin(a)]); }
  dinge.sort(function (p, q) { return p[1] - q[1]; });
  dinge.forEach(function (d, j) { emoji(x, sym, cx + Math.cos(d[0]) * 44, by - 20 + d[1] * 7 + Math.sin(t * 3 + j) * 2.5, 19 + (d[1] + 1) * 3); });
  for (k = 0; k < 8; k++) {
    x.beginPath(); x.moveTo(cx, by - 112);
    x.lineTo(cx - 70 + k * 17.5, by - 72); x.lineTo(cx - 70 + (k + 1) * 17.5, by - 72); x.closePath();
    x.fillStyle = k % 2 ? '#fff4e0' : '#3c8ce7'; x.fill();
  }
  for (k = 0; k < 8; k++) kreis(x, cx - 61.25 + k * 17.5, by - 72, 3, (Math.floor(t * 3) + k) % 2 ? '#ffe27a' : '#fff');
  kreis(x, cx, by - 114, 4, '#ffc93c');
}
function zeichneRiesenrad(x, cx, cy, t) {
  var r = 78, w = t * 0.22, k, a;
  x.strokeStyle = '#5e381b'; x.lineWidth = 6; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx - 42, cy + r + 24); x.moveTo(cx, cy); x.lineTo(cx + 42, cy + r + 24); x.stroke();
  x.strokeStyle = '#efe6d6'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, r * 0.86, 0, Math.PI * 2); x.stroke();
  x.beginPath(); for (k = 0; k < 12; k++) { a = w + k * Math.PI / 6; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke();
  for (k = 0; k < 24; k++) { a = w + k * Math.PI / 12; kreis(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.2, (k + Math.floor(t * 2)) % 3 ? '#ffe27a' : '#ff7ab8'); }
  var farben = ['#e8453c', '#3c8ce7', '#2fb36d', '#ffc93c'];
  for (k = 0; k < 8; k++) {
    a = w + k * Math.PI / 4; var gx = cx + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
    x.strokeStyle = '#efe6d6'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx, gy + 8); x.stroke();
    x.fillStyle = farben[k % 4]; x.beginPath(); x.moveTo(gx - 9, gy + 8); x.lineTo(gx + 9, gy + 8); x.lineTo(gx + 7, gy + 20); x.lineTo(gx - 7, gy + 20); x.closePath(); x.fill();
  }
  kreis(x, cx, cy, 8, '#ffc93c'); kreis(x, cx, cy, 3, '#7a4a26');
}
function zeichneKette(x, sym, t) {
  x.strokeStyle = '#5e381b'; x.lineWidth = 4;
  x.beginPath(); x.moveTo(8, 214); x.lineTo(8, 40); x.moveTo(632, 214); x.lineTo(632, 40); x.stroke();
  x.strokeStyle = '#3b2410'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(8, 44); x.quadraticCurveTo(320, 96, 632, 44); x.stroke();
  var farben = ['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff7a', '#ff8ef0'];
  for (var k = 1; k < 20; k++) {
    var u = k / 20, bx = (1 - u) * (1 - u) * 8 + 2 * (1 - u) * u * 320 + u * u * 632, by = (1 - u) * (1 - u) * 44 + 2 * (1 - u) * u * 96 + u * u * 44;
    if (k % 2) emoji(x, sym, bx, by + 9, 15);
    else { x.save(); x.globalAlpha *= 0.35 + 0.65 * ((Math.floor(t * 2.5) + k) % 2); kreis(x, bx, by + 4, 3.5, farben[(k / 2) % 5]); x.restore(); }
  }
}

/* ================= Das Spiel ================= */
function start(container, opts) {
  opts = opts || {};
  var KEY = opts.speicher || 'spiele-ecke-raetsel', dead = false;
  if (!document.getElementById('rr-stil')) { var stil = document.createElement('style'); stil.id = 'rr-stil'; stil.textContent = CSS; document.head.appendChild(stil); }

  function laden() { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v) return ergaenzen(d); } catch (e) {} return neuerStand(); }
  var S = laden(), L = S.lauf, ersterStart = !S.gesehen.willkommen;
  function kurzText() {
    if (L) return '🎡 Game in progress: puzzle ' + (L.nr + 1) + ' of ' + L.laenge;
    return platzInfo(S.platz).sym + ' ' + platzName(S.platz) + ': ' + S.gekauft.length + ' of 10 · 🪙 ' + fmt(S.taler);
  }
  function sichern() { S.lauf = L; S.kurz = kurzText(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---- Aufbau ---- */
  var root = document.createElement('div');
  root.className = 'rr';
  root.innerHTML =
    '<div class="rr-kopf"><button type="button" class="rr-k" data-a="zurueck" hidden>🎪 Fair</button>' +
    '<div class="rr-titel"><b></b><small></small></div><button type="button" class="rr-k" data-a="mehr">☰ More</button></div>' +
    '<div class="rr-seite rr-menue"><div class="rr-rummelbox"><canvas></canvas></div><div class="rr-menuunten"><div class="rr-stand"></div><div class="rr-mk"></div></div></div>' +
    '<div class="rr-seite rr-spiel" hidden><div class="rr-tafel"></div><div class="rr-zeile"><span class="rr-kat"></span><span class="rr-meldung"></span></div>' +
    '<div class="rr-leute"></div><div class="rr-radbox"><canvas></canvas></div><div class="rr-steuer"></div></div>' +
    '<div class="rr-toast"></div><div class="rr-ov" hidden></div>';
  container.appendChild(root);
  function q(s) { return root.querySelector(s); }
  var zurueckEl = q('[data-a=zurueck]'), titelB = q('.rr-titel b'), titelS = q('.rr-titel small');
  var menueEl = q('.rr-menue'), rCanvas = q('.rr-rummelbox canvas'), standEl = q('.rr-stand'), mkEl = q('.rr-mk');
  var spielEl = q('.rr-spiel'), tafelEl = q('.rr-tafel'), katEl = q('.rr-kat'), meldEl = q('.rr-meldung'), leuteEl = q('.rr-leute');
  var radCanvas = q('.rr-radbox canvas'), steuerEl = q('.rr-steuer'), toastEl = q('.rr-toast'), ovEl = q('.rr-ov');
  var seite = 'menue', quer = false, felder = L ? tafelFelder(RAETSEL[L.rid].t) : [], eingabe = null, animiert = false, wahl = null;

  /* ---- Ton und Wackeln ---- */
  var actx = null, getippt = false;
  function ton(f, d, typ, vol, wann) {
    if (!S.einst.ton) return;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
      if (actx.state === 'suspended') actx.resume();
      var t = actx.currentTime + (wann || 0), o = actx.createOscillator(), g = actx.createGain();
      o.type = typ || 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.03);
    } catch (e) {}
  }
  var klang = {
    tick: function () { ton(1500, 0.025, 'square', 0.03); },
    ding: function () { ton(988, 0.18, 'sine', 0.15); ton(1480, 0.22, 'sine', 0.09, 0.06); },
    nein: function () { ton(220, 0.3, 'sawtooth', 0.07); ton(175, 0.35, 'sawtooth', 0.06, 0.12); },
    pleite: function () { [440, 370, 311, 262].forEach(function (f, i) { ton(f, 0.22, 'triangle', 0.12, i * 0.13); }); },
    kasse: function () { ton(1318, 0.12, 'triangle', 0.11); ton(1760, 0.2, 'triangle', 0.09, 0.08); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { ton(f, 0.3, 'triangle', 0.13, i * 0.12); }); ton(1047, 0.6, 'sine', 0.09, 0.5); },
    klick: function () { ton(660, 0.05, 'sine', 0.05); }
  };
  function wackeln(ms) { if (!S.einst.wackeln || !getippt) return; try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
  root.addEventListener('pointerdown', function () { getippt = true; }, true);

  /* ---- Fenster, Meldungen ---- */
  var ovArt = '', toastT = 0;
  function zeigeOv(art, html) { if (startBild && art !== 'willkommen') { var sb0 = startBild; startBild = null; sb0.zu(true); } var gleich = !ovEl.hidden && ovArt === art; ovArt = art; ovEl.innerHTML = '<div class="rr-box' + (gleich ? ' rr-still' : '') + '">' + html + '</div>'; ovEl.hidden = false; }
  function hideOv() { ovEl.hidden = true; ovEl.innerHTML = ''; ovArt = ''; }
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('rr-zeig'); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('rr-zeig'); }, 2600); }
  function meldung(t) { meldEl.textContent = t; }
  function sag(p, art, text) { meldung(p.sym + ' ' + p.name + ': „' + (text || zufall(CPUS[p.cpu].sprueche[art])) + '“'); }
  function tempo(ms) { return S.einst.tempo === 'flott' ? ms * 0.6 : ms; }
  function istDu(p) { return p.name === 'You'; }

  /* ---- Rätsel-Zustand ---- */
  function istOffen(c) { return L.genannt.indexOf(c) >= 0; }
  function zaehle(c) { var n = 0; felder.forEach(function (f) { if (f.c === c) n++; }); return n; }
  function versteckt() { return felder.filter(function (f) { return f.b && !istOffen(f.c); }); }
  function anteilOffen() { var alle = 0, auf = 0; felder.forEach(function (f) { if (f.b) { alle++; if (istOffen(f.c)) auf++; } }); return alle ? auf / alle : 1; }
  function mitlauteUebrig() { return versteckt().some(function (f) { return !istVokal(f.c); }); }
  function vokaleUebrig() { return versteckt().some(function (f) { return istVokal(f.c); }); }

  /* ---- Abläufe mit Pausen (die Computer ziehen nacheinander; „Ich weiß es!“ darf dazwischen) ---- */
  var token = 0, timer = 0, wartet = null, weissWartet = false;
  function folge(f, ms) {
    wartet = f;
    if (seite !== 'spiel') return;
    if (weissWartet && L && !L.fertig && L.sp[L.dran].cpu != null) { mitratenOeffnen(); return; }
    var tk = token; clearTimeout(timer);
    timer = setTimeout(function () {
      if (dead || tk !== token || seite !== 'spiel') return;
      if (!root.isConnected) return;   /* gerade nicht zu sehen (anderer Bereich in einer App): die Mitspieler warten, resume() macht weiter */
      wartet = null; f();
    }, tempo(ms));
  }
  function stopp() { token++; clearTimeout(timer); }
  function weiterNach() { var f = wartet; wartet = null; folge(f || function () { zugStart(); }, 500); }

  /* ---- Zeichnen: Kopf, Tafel, Leute, Steuerung ---- */
  var STUFEN = { leicht: '🌱 Relaxed', normal: '⭐ Normal', schwer: '🔥 Tricky' };
  function kopfZeichnen() {
    zurueckEl.hidden = seite !== 'spiel';
    if (seite === 'spiel' && L) { titelB.textContent = 'Puzzle ' + (L.nr + 1) + ' of ' + L.laenge; titelS.textContent = (STUFEN[L.stufe] || '') + ' · 🎡 Puzzle Wheel'; }
    else { titelB.textContent = '🎡 Puzzle Wheel'; titelS.textContent = '🪙 ' + fmt(S.taler) + ' coins for your fair'; }
  }
  function tafelZeichnen(intro) {
    if (animiert && !intro) return;
    var h = '', n = 0;
    felder.forEach(function (f, i) {
      var cls, inhalt = '', st = '';
      if (!f.c) cls = 'rr-leer';
      else if (!f.b) { cls = 'rr-zeichen'; inhalt = f.c; }
      else if (istOffen(f.c)) { cls = 'rr-auf'; inhalt = f.z || f.c; }
      else {
        cls = 'rr-zu';
        if (eingabe) { var k = eingabe.slots.indexOf(i); if (k >= 0) { if (eingabe.werte[k]) { inhalt = eingabe.werte[k]; cls += ' rr-ein'; } if (k === eingabe.pos) cls += ' rr-cursor'; } }
      }
      if (intro && f.c) { cls += ' rr-rein'; st = ' style="animation-delay:' + (n++ * 18) + 'ms"'; }
      h += '<div class="rr-f ' + cls + '" data-i="' + i + '"' + st + '>' + esc(inhalt) + '</div>';
    });
    tafelEl.innerHTML = h;
  }
  function aufdecken(c, fertig) {
    var idx = [];
    felder.forEach(function (f, i) { if (f.c === c) idx.push(i); });
    animiert = true;
    var k = 0, meinL = L;
    (function eins() {
      if (dead) return;
      if (L !== meinL) { animiert = false; return; }   /* Spiel wurde inzwischen beendet */
      if (k >= idx.length) { animiert = false; if (fertig) fertig(); return; }
      var el = tafelEl.children[idx[k]];
      if (el) { el.className = 'rr-f rr-auf rr-neu'; el.textContent = felder[idx[k]].z || c; }
      klang.ding(); k++;
      setTimeout(eins, tempo(380));
    })();
  }
  function katZeichnen() { var K = KATS[RAETSEL[L.rid].k]; katEl.textContent = K.s + ' ' + K.k; }
  function leuteZeichnen(plus) {
    if (!L) return;
    leuteEl.innerHTML = L.sp.map(function (p, i) {
      return '<div class="rr-p' + (i === L.dran && !L.fertig ? ' rr-dran' : '') + (i === plus ? ' rr-plus' : '') + '"><i>' + p.sym + '</i><div><b>' + esc(p.name) + (p.klee ? ' 🍀' : '') +
        '</b><span>🪙 ' + fmt(p.runde) + '</span><small>Bank ' + fmt(p.kasse) + '</small></div></div>';
    }).join('');
  }
  var REIHEN = ['ABCDEFGH', 'IJKLMNOP', 'QRSTUVW', 'XYZ'];
  function mehrereMenschen() { return L.sp.filter(function (p) { return p.cpu == null; }).length > 1; }
  function tastenHtml(art) {
    var kopf;
    if (art === 'mitlaut') kopf = '<span>🎯 ' + fmt(L.wert) + ' coins per letter – which consonant?</span>';
    else if (art === 'vokal') kopf = '<span>🅰️ Which vowel? (costs ' + VOKALPREIS + ')</span><button type="button" class="rr-k" data-a="vokalzurueck">✖ Never mind</button>';
    else kopf = '<span>✍️ ' + (mehrereMenschen() ? esc(L.sp[eingabe.wer].name) + ': ' : '') + 'Type the missing letters</span><button type="button" class="rr-k" data-a="loesenab">✖ Cancel</button>';
    var h = '<div class="rr-tkopf">' + kopf + '</div><div class="rr-tasten">';
    REIHEN.forEach(function (r, ri) {
      h += '<div class="rr-tr">';
      r.split('').forEach(function (c) {
        var v = istVokal(c), weg = istOffen(c), aus = weg || (art === 'mitlaut' && v) || (art === 'vokal' && !v);
        h += '<button type="button" class="rr-t' + (v ? ' rr-v' : '') + '" data-t="' + c + '"' + (aus ? ' disabled' : '') + '>' + c + '</button>';
      });
      if (ri === 3 && art === 'loesen') h += '<button type="button" class="rr-t rr-breitt" data-t="⌫">⌫</button><button type="button" class="rr-t rr-breitt rr-gruen" data-a="loesenok">✔ Done</button>';
      h += '</div>';
    });
    return h + '</div>';
  }
  function steuerZeichnen() {
    if (!L) { steuerEl.innerHTML = ''; return; }
    var p = L.sp[L.dran], h = '';
    if (eingabe) h = tastenHtml('loesen');
    else if (L.fertig) h = '';
    else if (p.cpu != null) {
      if (L.sp.some(function (x) { return x.cpu == null; }))
        h = '<div class="rr-warten"><button type="button" class="rr-k rr-gelb" data-a="weiss">🙋 I know it!</button><small>' + esc(p.name) + ' is up. Jump in and guess anytime – wrong guesses are free.</small></div>';
    }
    else if (L.phase === 'mitlaut') h = tastenHtml('mitlaut');
    else if (L.phase === 'vokal') h = tastenHtml('vokal');
    else if (L.phase === 'zug') {
      var mu = mitlauteUebrig(), kv = p.runde >= VOKALPREIS && vokaleUebrig();
      h = '<div class="rr-akt">' +
        '<button type="button" class="rr-k rr-gruen rr-dreh' + (mu ? '' : ' rr-aus') + '" data-a="drehen"><i>🎡</i>' + (mu ? 'Spin the wheel' : 'Only vowels left') + '</button>' +
        '<button type="button" class="rr-k rr-blau' + (kv ? '' : ' rr-aus') + '" data-a="vokal"><i>🅰️</i>Buy a vowel<small>' + VOKALPREIS + ' coins</small></button>' +
        '<button type="button" class="rr-k rr-gelb" data-a="loesen"><i>💡</i>Solve<small>I know it</small></button>' +
        '<button type="button" class="rr-k' + (p.tipps > 0 ? '' : ' rr-aus') + '" data-a="tipp"><i>🔎</i>Hint<small>' + (p.tipps > 0 ? `${p.tipps} left` : 'none left') + '</small></button></div>';
    }
    else h = '<div class="rr-warten"><small>' + (rad.dreht ? '🎡 The wheel is spinning …' : '⏳ Just a moment …') + '</small></div>';
    steuerEl.innerHTML = h;
    root.classList.toggle('rr-tasten-an', h.indexOf('rr-tasten') >= 0);   /* hochkant: Tastatur kommt an die Stelle des Rads */
  }

  /* ---- Das Rad ---- */
  var SEG = Math.PI * 2 / RAD.length;
  var rad = { w: Math.random() * 6, v: 0, a: 0, dreht: false, fertig: null, letzt: -1, wert: null, blink: 0 };
  function segUnterZeiger(w) { var a = ((-Math.PI / 2 - w) % (Math.PI * 2) + Math.PI * 4) % (Math.PI * 2); return Math.round(a / SEG) % RAD.length; }
  function drehen(fertig, schnell) {
    if (rad.dreht) return;
    var dist = ((schnell ? 2 : 3) + Math.random() * 1.6) * Math.PI * 2, dauer = schnell ? 2.0 : 3.3;
    rad.v = 2 * dist / dauer; rad.a = rad.v / dauer; rad.dreht = true; rad.fertig = fertig; rad.wert = null; rad.letzt = segUnterZeiger(rad.w);
    if (L && L.sp[L.dran].cpu == null) steuerZeichnen();
  }
  function radSchritt(dt) {
    if (!rad.dreht) return;
    rad.w += rad.v * dt; rad.v -= rad.a * dt;
    var s = segUnterZeiger(rad.w);
    if (s !== rad.letzt) { rad.letzt = s; klang.tick(); }
    if (rad.v <= 0) {
      rad.v = 0; rad.dreht = false;
      var i = segUnterZeiger(rad.w); rad.w = -Math.PI / 2 - i * SEG;   /* genau mittig einrasten */
      rad.wert = RAD[i]; rad.blink = 1.4;
      var f = rad.fertig; rad.fertig = null; if (f) f(RAD[i]);
    }
  }
  function passe(cv) {
    var b = cv.parentNode.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(2, Math.round(b.width * d)), h = Math.max(2, Math.round(b.height * d));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  var zeit = 0;
  function radZeichnen() {
    passe(radCanvas);
    var x = radCanvas.getContext('2d'), W = radCanvas.width, H = radCanvas.height, d = Math.min(2, window.devicePixelRatio || 1);
    x.clearRect(0, 0, W, H);
    var r = Math.min(W / 2 - 8 * d, (H - 20 * d) / 2 - 4 * d); if (r < 24) return;
    var cx = W / 2, cy = H / 2 + 6 * d, w = rad.w, n = RAD.length, i;
    var hell = !rad.dreht && rad.blink > 0 && Math.floor(rad.blink * 6) % 2 === 0 ? segUnterZeiger(w) : -1;
    kreis(x, cx, cy + 3 * d, r + 7 * d, 'rgba(0,0,0,.3)');
    kreis(x, cx, cy, r + 7 * d, '#7a4a26');
    for (i = 0; i < n; i++) {
      var a0 = w + (i - 0.5) * SEG, v = RAD[i];
      x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, a0, a0 + SEG); x.closePath();
      x.fillStyle = v === 'P' ? '#262130' : v === 'Z' ? '#f4f1ea' : v === 'K' ? '#2fb36d' : RADFARBEN[i % RADFARBEN.length];
      x.fill();
      if (i === hell) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.2 * d; x.stroke();
      x.save(); x.translate(cx, cy); x.rotate(w + i * SEG); x.textAlign = 'right'; x.textBaseline = 'middle';
      var fs = Math.max(9, r * 0.14);
      if (typeof v === 'number') { x.font = '900 ' + Math.round(fs) + 'px ' + SCHRIFT; x.fillStyle = '#fff'; x.fillText(String(v), r - 6 * d, 1); }
      else { x.font = Math.round(fs * 1.15) + 'px ' + EMO; x.fillStyle = '#000'; x.fillText(v === 'P' ? '💥' : v === 'Z' ? '😴' : '🍀', r - 4 * d, 1); }
      x.restore();
    }
    for (i = 0; i < n; i++) { var a = w + (i + 0.5) * SEG; kreis(x, cx + Math.cos(a) * (r + 3.5 * d), cy + Math.sin(a) * (r + 3.5 * d), 2.3 * d, (i + Math.floor(zeit * 3)) % 2 ? '#ffe27a' : '#ffffff'); }
    kreis(x, cx, cy, r * 0.23, '#ffc93c'); kreis(x, cx, cy, r * 0.19, '#fff3d6');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (typeof rad.wert === 'number' && !rad.dreht) { x.font = '900 ' + Math.round(Math.max(9, r * 0.115)) + 'px ' + SCHRIFT; x.fillStyle = '#3b2410'; x.fillText(fmt(rad.wert), cx, cy + 1); }
    else { x.font = Math.round(Math.max(10, r * 0.17)) + 'px ' + EMO; x.fillText(rad.dreht || rad.wert == null ? '🎡' : rad.wert === 'P' ? '💥' : rad.wert === 'Z' ? '😴' : '🍀', cx, cy + 1); }
    var zy = cy - r - 9 * d;
    x.beginPath(); x.moveTo(cx - 11 * d, zy - 6 * d); x.lineTo(cx + 11 * d, zy - 6 * d); x.lineTo(cx, zy + 16 * d); x.closePath();
    x.fillStyle = '#e8453c'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2 * d; x.stroke();
  }

  /* ---- Der Rummelplatz ---- */
  var rz = 0, besucher = [], funken = [], feuerT = 0, flocken = [], neuDing = -1, neuT = 9;
  function dingZeichnen(x, P, i, hat) {
    var d = P.dinge[i], art = d[0], sym = d[1], sl = SLOT[i];
    if (P.wasser && (i === 6 || i === 7)) sl = [(i === 6 ? 150 : 470) + Math.sin(rz * 0.35 + i) * 24, 214];
    x.save();
    if (!hat) x.globalAlpha = 0.15;
    if (hat && i === neuDing && neuT < 1.2 && sl) { var sc = 1 + Math.sin(Math.min(1, neuT / 0.6) * Math.PI) * 0.22; x.translate(sl[0], sl[1]); x.scale(sc, sc); x.translate(-sl[0], -sl[1]); }
    if (art === 'lampions') zeichneKette(x, sym, rz);
    else if (art === 'bude') zeichneBude(x, sl[0], sl[1], sym, BUDENFARBEN[i % BUDENFARBEN.length]);
    else if (art === 'zelt') zeichneZelt(x, sl[0], sl[1], sym);
    else if (art === 'karussell') zeichneKarussell(x, sl[0], sl[1], sym, rz);
    else if (art === 'riesenrad') zeichneRiesenrad(x, sl[0], sl[1], rz);
    else if (art === 'figur') emoji(x, sym, sl[0], sl[1] - (i === 4 ? 44 : 26) + Math.sin(rz * 2 + i) * 3, i === 4 ? 84 : 46);
    x.restore();
    if (hat && i === neuDing && neuT < 2.5 && sl) {
      x.save(); x.globalAlpha = Math.max(0, 1 - neuT / 2.5);
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4 + neuT * 2, rr = 30 + neuT * 30; emoji(x, '✨', sl[0] + Math.cos(a) * rr, sl[1] - 40 + Math.sin(a) * rr * 0.6, 16); }
      x.restore();
    }
  }
  /* Himmel über die ganze Fläche: Sterne oder Wolken, Mond, und bei viel Platz ein großes Festplatz-Schild */
  function himmelZeichnen(x, W, H, oy, s, P, nacht) {
    var d = Math.min(2, window.devicePixelRatio || 1), hoehe = oy + 150 * s, k;
    if (nacht) {
      STERNE.forEach(function (st) { x.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(rz * 0.8 + st[3])); kreis(x, st[0] / RVW * W, st[1] / 150 * hoehe * 0.92, st[2] * Math.max(1, s), '#fff'); });
      x.globalAlpha = 1;
      if (oy >= 60 * s) { kreis(x, W * 0.86, Math.min(oy * 0.22, hoehe * 0.2) + 16 * s, 17 * s, '#fff6d0'); kreis(x, W * 0.86 + 7 * s, Math.min(oy * 0.22, hoehe * 0.2) + 12 * s, 14 * s, P.himmel[0]); }
    } else {
      x.fillStyle = 'rgba(255,255,255,.75)';
      for (k = 0; k < 4; k++) {
        var cw = (60 + k * 14) * s, cx = ((k * 0.31 + rz * 0.004 * (1 + k * 0.3)) % 1.3) * (W + cw * 2) - cw, cy = hoehe * (0.12 + 0.17 * (k % 3));
        ellipse(x, cx, cy, cw * 0.5, cw * 0.2, 'rgba(255,255,255,.7)'); ellipse(x, cx - cw * 0.18, cy - cw * 0.1, cw * 0.24, cw * 0.18, 'rgba(255,255,255,.7)'); ellipse(x, cx + cw * 0.14, cy - cw * 0.13, cw * 0.2, cw * 0.16, 'rgba(255,255,255,.7)');
      }
    }
    if (oy / d < 130) return;
    /* das Schild: Name des Festplatzes und 10 Lämpchen, eins je gebautem Stück */
    var bw = Math.min(W * 0.84, 460 * d), bh = Math.min(96 * d, oy * 0.6), bx = (W - bw) / 2, by = Math.max(14 * d, oy * 0.42 - bh / 2);
    x.strokeStyle = '#5e381b'; x.lineWidth = 3 * d;
    x.beginPath(); x.moveTo(bx + bw * 0.18, 0); x.lineTo(bx + bw * 0.18, by); x.moveTo(bx + bw * 0.82, 0); x.lineTo(bx + bw * 0.82, by); x.stroke();
    x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.roundRect ? x.roundRect(bx + 3 * d, by + 5 * d, bw, bh, 16 * d) : x.rect(bx + 3 * d, by + 5 * d, bw, bh); x.fill();
    x.fillStyle = '#7a4a26'; x.beginPath(); x.roundRect ? x.roundRect(bx, by, bw, bh, 16 * d) : x.rect(bx, by, bw, bh); x.fill();
    x.strokeStyle = '#ffd46b'; x.lineWidth = 2.5 * d; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'middle';
    var fs = Math.round(Math.min(30 * d, bh * 0.32, bw / 11));
    x.font = '900 ' + fs + 'px ' + SCHRIFT; x.fillStyle = '#fff3d6';
    x.fillText(platzName(S.platz), W / 2 + fs * 0.6, by + bh * 0.34);
    emoji(x, P.sym, W / 2 - x.measureText(platzName(S.platz)).width / 2 - fs * 0.1, by + bh * 0.34, fs);
    var lr = Math.min(9 * d, bw / 34), abst = Math.min(bw * 0.085, lr * 3.6);
    for (k = 0; k < 10; k++) {
      var lx = W / 2 + (k - 4.5) * abst, ly = by + bh * 0.72, an = S.gekauft.indexOf(k) >= 0;
      if (an) { x.save(); x.shadowColor = '#ffe27a'; x.shadowBlur = 10 * d * (0.7 + 0.3 * Math.sin(rz * 3 + k)); kreis(x, lx, ly, lr, '#ffe27a'); x.restore(); }
      else kreis(x, lx, ly, lr, '#4a2f18');
    }
  }
  function rummelZeichnen(dt) {
    passe(rCanvas);
    var x = rCanvas.getContext('2d'), W = rCanvas.width, H = rCanvas.height;
    rz += dt; neuT += dt;
    var P = platzInfo(S.platz), nacht = P.name !== 'Village Fair' && P.name !== 'Harbor Festival';
    var s = Math.min(W / RVW, H / RVH), ox = (W - RVW * s) / 2, oy = H - RVH * s;
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.himmel[0]); g.addColorStop(1, P.himmel[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = P.boden; x.fillRect(0, oy + 212 * s, W, H);
    himmelZeichnen(x, W, H, oy, s, P, nacht);
    x.save(); x.translate(ox, oy); x.scale(s, s);
    if (nacht) { if (oy < 60 * s) kreis(x, 592, 40, 15, '#fff6d0'); }
    else kreis(x, P.wasser ? 90 : 586, P.wasser ? 46 : 150, 22, P.wasser ? '#fff4b0' : '#ffb347');
    if (P.wasser) {
      x.fillStyle = '#3f8fcf'; x.fillRect(-2000, 176, 4640, 36);
      x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2;
      for (var wv = 0; wv < 18; wv++) { var wx = (wv * 70 + rz * 14) % 1260 - 310; x.beginPath(); x.moveTo(wx, 194); x.quadraticCurveTo(wx + 12, 188, wx + 24, 194); x.stroke(); }
    }
    x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(-2000, 276, 4640, 16);
    function hat(i) { return S.gekauft.indexOf(i) >= 0; }
    [8, 4, 0, 1, 2, 3, 5, 6, 7].forEach(function (i) { dingZeichnen(x, P, i, hat(i)); });
    /* Besucher: je mehr gebaut ist, desto mehr Leute */
    var soll = Math.min(14, 1 + S.gekauft.length + Math.floor(S.gekauft.length / 2));
    while (besucher.length < soll) besucher.push({ x: Math.random() * RVW, y: 280 + Math.random() * 14, v: (Math.random() < 0.5 ? -1 : 1) * (10 + Math.random() * 14), sym: zufall(LEUTE), ph: Math.random() * 6 });
    if (besucher.length > soll) besucher.length = soll;
    besucher.sort(function (a, b) { return a.y - b.y; });
    besucher.forEach(function (b) {
      b.x += b.v * dt; if (b.x < -30) b.x = RVW + 30; if (b.x > RVW + 30) b.x = -30;
      x.save(); x.translate(b.x, b.y - Math.abs(Math.sin(rz * 6 + b.ph)) * 2); if (b.v > 0) x.scale(-1, 1); emoji(x, b.sym, 0, 0, 20); x.restore();
    });
    if (hat(9)) {
      feuerT -= dt;
      if (feuerT <= 0) {
        feuerT = 1.2 + Math.random() * 1.4;
        var fx = 80 + Math.random() * 480, fy = 30 + Math.random() * 80, farbe = zufall(['#ff5a5a', '#ffd84a', '#5ad1ff', '#7dff7a', '#ff8ef0', '#ffffff']);
        for (var k = 0; k < 28; k++) { var a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 50; funken.push({ x: fx, y: fy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.3, f: farbe }); }
      }
      funken = funken.filter(function (f) { f.t -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 28 * dt; return f.t > 0; });
      funken.forEach(function (f) { x.globalAlpha = Math.min(1, f.t); kreis(x, f.x, f.y, 2, f.f); });
      x.globalAlpha = 1;
    } else { x.globalAlpha = 0.16; emoji(x, P.dinge[9][1], 320, 40, 34); x.globalAlpha = 1; }
    if (P.schnee) {
      while (flocken.length < 60) flocken.push({ x: Math.random() * 1000 - 180, y: Math.random() * 300, v: 12 + Math.random() * 18, r: 1 + Math.random() * 2 });
      x.fillStyle = 'rgba(255,255,255,.85)';
      flocken.forEach(function (f) { f.y += f.v * dt; f.x += Math.sin(rz + f.r * 3) * 6 * dt; if (f.y > 300) { f.y = -5; f.x = Math.random() * 1000 - 180; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill(); });
    }
    x.restore();
  }

  /* ---- Seiten ---- */
  function zeigeSeite(s) {
    seite = s;
    menueEl.hidden = s !== 'menue'; spielEl.hidden = s !== 'spiel';
    if (s === 'menue') menueZeichnen(); else kopfZeichnen();
    groesse();
  }
  function menueZeichnen() {
    kopfZeichnen();
    var P = platzInfo(S.platz), naechst = null, kann = false;
    P.dinge.forEach(function (d, i) {
      if (S.gekauft.indexOf(i) >= 0) return;
      var pr = dingPreis(S.platz, i);
      if (S.taler >= pr) kann = true;
      if (!naechst || pr < naechst.pr) naechst = { d: d, pr: pr };
    });
    standEl.innerHTML = P.sym + ' <b>' + esc(platzName(S.platz)) + '</b>: ' + S.gekauft.length + ' of 10 built<br>' +
      (naechst ? 'Next up: ' + naechst.d[1] + ' ' + esc(naechst.d[2]) + ' for ' + fmt(naechst.pr) + ' coins' + (S.taler >= naechst.pr ? ' – you can afford it! 🎉' : '') : '🎉 All built!');
    var h = L ? '<button type="button" class="rr-k rr-gruen rr-breit" data-a="spielen">▶ Keep playing <small>(puzzle ' + (L.nr + 1) + ' of ' + L.laenge + ')</small></button>'
              : '<button type="button" class="rr-k rr-gruen rr-breit" data-a="spielen">🎡 Play</button>';
    h += '<button type="button" class="rr-k rr-gelb' + (kann || !naechst ? ' rr-punkt' : '') + '" data-a="laden">' + (naechst ? '🎪 Build your fair' : '➡ Next fairground') + '</button>';
    h += L ? '<button type="button" class="rr-k" data-a="neu">🆕 New game</button>' : '<button type="button" class="rr-k" data-a="hilfe">❓ How to play</button>';
    mkEl.innerHTML = h;
  }
  function zumMenue() { stopp(); eingabe = null; hideOv(); zeigeSeite('menue'); sichern(); }

  /* ---- Ein neues Spiel ---- */
  function zeigeSetup() {
    if (!wahl) wahl = { modus: S.einst.modus, stufe: S.einst.stufe, laenge: S.einst.laenge, namen: S.einst.namen.slice() };
    function o(feld, wert, sym, titel, sub) {
      return '<button type="button" data-w="' + feld + '|' + wert + '" class="' + (String(wahl[feld]) === String(wert) ? 'rr-an' : '') + '"><i>' + sym + '</i><span>' + titel + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>';
    }
    var h = '<h2>🎡 New game</h2><h3>Who’s playing?</h3><div class="rr-wahl">' +
      o('modus', 'solo', '🙂', 'Just me', 'vs. Granny Grace and Captain Cal') +
      o('modus', 'zwei', '👫', 'Two players', 'taking turns on this device – plus Captain Cal') +
      o('modus', 'drei', '👨‍👩‍👦', 'Three players', 'people only, taking turns on this device') + '</div>';
    if (wahl.modus !== 'solo') {
      h += '<h3>Your names</h3><div class="rr-namen">';
      for (var i = 0; i < (wahl.modus === 'zwei' ? 2 : 3); i++) h += '<label>' + MENSCHEN_SYM[i] + '<input type="text" maxlength="14" data-name="' + i + '" value="' + esc(wahl.namen[i] || '') + '"></label>';
      h += '</div>';
    }
    h += '<h3>How hard?</h3><div class="rr-wahl rr-drei">' + o('stufe', 'leicht', '🌱', 'Relaxed', '3 hints') + o('stufe', 'normal', '⭐', 'Normal', '1 hint') + o('stufe', 'schwer', '🔥', 'Tricky', 'no hints') + '</div>';
    h += '<h3>How long?</h3><div class="rr-wahl rr-zwei">' + o('laenge', 3, '⏱️', '3 puzzles', 'about 10 minutes') + o('laenge', 5, '⌛', '5 puzzles', 'about 20 minutes') + '</div>';
    h += '<button type="button" class="rr-k rr-gruen" data-a="los">▶ Let’s go!</button><button type="button" class="rr-k" data-a="zu">Back</button>';
    var box = ovArt === 'setup' && ovEl.querySelector('.rr-box'), oben = box ? box.scrollTop : 0;
    zeigeOv('setup', h);
    if (oben) ovEl.querySelector('.rr-box').scrollTop = oben;
  }
  function namenLesen() {
    var ins = ovEl.querySelectorAll('input[data-name]');
    for (var i = 0; i < ins.length; i++) wahl.namen[+ins[i].getAttribute('data-name')] = ins[i].value.trim().slice(0, 14);
  }
  function wahlSetzen(w) { namenLesen(); var t = w.split('|'); wahl[t[0]] = t[0] === 'laenge' ? +t[1] : t[1]; klang.klick(); zeigeSetup(); }
  function neuesSpiel() {
    namenLesen();
    var anz = wahl.modus === 'solo' ? 1 : wahl.modus === 'zwei' ? 2 : 3, sp = [], i;
    for (i = 0; i < anz; i++) sp.push({ name: anz === 1 ? 'You' : (wahl.namen[i] || 'Player ' + (i + 1)), sym: MENSCHEN_SYM[i], cpu: null, kasse: 0, runde: 0, klee: 0, tipps: 0 });
    (anz === 1 ? [0, 1] : anz === 2 ? [1] : []).forEach(function (c) { sp.push({ name: CPUS[c].name, sym: CPUS[c].sym, cpu: c, kasse: 0, runde: 0, klee: 0, tipps: 0 }); });
    S.einst.modus = wahl.modus; S.einst.stufe = wahl.stufe; S.einst.laenge = wahl.laenge; S.einst.namen = wahl.namen.slice(0, 3);
    wahl = null; hideOv();
    L = { sp: sp, dran: 0, nr: 0, laenge: S.einst.laenge, stufe: S.einst.stufe, rid: -1, genannt: '', wert: 0, phase: 'zug', mild: 0, start: 0, fertig: false, letzt: null };
    stopp(); wartet = null; weissWartet = false; eingabe = null;
    naechstesRaetsel();
  }
  function naechstesRaetsel() {
    var letzteK = L.rid >= 0 ? RAETSEL[L.rid].k : -1;
    var frei = RAETSEL.filter(function (r) { return S.benutzt.indexOf(r.id) < 0 && umbrechen(r.t); });
    if (frei.length < 5) { S.benutzt = []; frei = RAETSEL.filter(function (r) { return umbrechen(r.t); }); }
    var anders = frei.filter(function (r) { return r.k !== letzteK; });
    if (anders.length) frei = anders;
    var r = zufall(frei);
    S.benutzt.push(r.id);
    L.rid = r.id; L.genannt = ''; L.wert = 0; L.fertig = false; L.letzt = null; L.mz = 0;
    var tp = L.stufe === 'leicht' ? 3 : L.stufe === 'normal' ? 1 : 0;
    L.sp.forEach(function (p) { p.runde = 0; p.klee = 0; p.tipps = p.cpu == null ? tp : 0; });
    L.dran = L.start % L.sp.length; L.start++;
    S.zahlen.raetsel++;
    felder = tafelFelder(r.t); eingabe = null; rad.wert = null;
    zeigeSeite('spiel');
    tafelEl.classList.remove('rr-geloest');
    tafelZeichnen(true); katZeichnen();
    zugStart();
  }
  function zugText(p) {
    var wer = istDu(p) ? 'You’re' : p.name + ' is';
    if (!mitlauteUebrig()) return '👉 ' + wer + ' up – only vowels left!';
    return '👉 ' + wer + ' up!';
  }
  function zugStart() {
    var p = L.sp[L.dran];
    L.wert = 0; eingabe = null;
    leuteZeichnen(); kopfZeichnen();
    if (p.cpu != null) { L.phase = 'cpu'; meldung(p.sym + ' ' + p.name + ' is up.'); steuerZeichnen(); sichern(); folge(cpuSchritt, 900); }
    else { L.phase = 'zug'; L.mz = (L.mz || 0) + 1; meldung(zugText(p)); steuerZeichnen(); sichern(); }
  }
  function naechster(kleeOk) {
    var p = L.sp[L.dran];
    if (kleeOk && p.klee > 0) {
      p.klee--; klang.kasse(); leuteZeichnen();
      meldung('🍀 The four-leaf clover saves ' + (istDu(p) ? 'you' : p.name) + ' – another turn!');
      folge(zugStart, 1300); return;
    }
    L.dran = (L.dran + 1) % L.sp.length;
    zugStart();
  }

  /* ---- Was am Rad passiert ---- */
  function radErgebnis(v) {
    if (!L) return;
    var p = L.sp[L.dran], cpu = p.cpu != null;
    if (!eingabe) steuerZeichnen();
    if (v === 'P') {
      p.runde = 0; klang.pleite(); wackeln(200); leuteZeichnen();
      meldung('💥 Bankrupt! ' + (istDu(p) ? 'Your' : p.name + '’s') + ' coins for this round are gone.');
      if (cpu) sag(p, 'pleite');
      sichern(); folge(function () { naechster(false); }, 1700); return;
    }
    if (v === 'Z') { klang.nein(); meldung('😴 Lose a turn – next player’s up.'); sichern(); folge(function () { naechster(true); }, 1500); return; }
    if (v === 'K') {
      p.klee++; klang.kasse(); leuteZeichnen();
      meldung('🍀 Four-leaf clover! One miss is free. ' + (istDu(p) ? 'You’re' : p.name + ' is') + ' up again.');
      sichern(); folge(cpu ? cpuSchritt : zugStart, 1500); return;
    }
    L.wert = v; L.phase = 'mitlaut'; sichern();
    if (cpu) { meldung('🎯 ' + fmt(v) + ' coins per letter!'); folge(cpuMitlaut, 900); }
    else { meldung('🎯 ' + fmt(v) + ' coins per letter! Which consonant?'); steuerZeichnen(); }
  }
  function aktDrehen() {
    if (!L || L.phase !== 'zug' || animiert || rad.dreht || eingabe) return;
    if (!mitlauteUebrig()) { toast('All consonants are showing – buy a vowel or solve!'); return; }
    L.phase = 'dreht'; meldung('🎡 The wheel is spinning …'); klang.klick();
    drehen(radErgebnis, false);
  }
  function mitlautGewaehlt(c) {
    var p = L.sp[L.dran], cpu = p.cpu != null;
    if (L.phase !== 'mitlaut' || istVokal(c) || istOffen(c)) return;
    L.genannt += c;
    var n = zaehle(c);
    L.phase = cpu ? 'cpu' : 'zeigt'; steuerZeichnen(); sichern();
    if (n > 0) {
      meldung((n === 1 ? 'One ' : n + '× ') + c + '! +' + fmt(n * L.wert) + ' coins');
      aufdecken(c, function () {
        p.runde += n * L.wert; klang.kasse(); leuteZeichnen(L.dran); sichern();
        if (!versteckt().length) { geloest(L.dran, false); return; }
        if (cpu) { sag(p, 'treffer'); folge(cpuSchritt, 1000); }
        else { L.phase = 'zug'; meldung(zugText(p)); steuerZeichnen(); sichern(); }
      });
    } else {
      klang.nein(); wackeln(60);
      meldung('No ' + c + ' in there. Next player’s up.');
      if (cpu) sag(p, 'daneben');
      folge(function () { naechster(true); }, 1400);
    }
  }
  function aktVokal() {
    var p = L.sp[L.dran];
    if (L.phase !== 'zug' || animiert || rad.dreht) return;
    if (!vokaleUebrig()) { toast('No vowels left to find.'); return; }
    if (p.runde < VOKALPREIS) { toast('A vowel costs ' + VOKALPREIS + ' coins from this round – spin the wheel first!'); return; }
    L.phase = 'vokal'; meldung('🅰️ Which vowel will it be?'); steuerZeichnen();
  }
  function vokalGewaehlt(c) {
    var p = L.sp[L.dran], cpu = p.cpu != null;
    if (!istVokal(c) || istOffen(c) || p.runde < VOKALPREIS) return;
    p.runde -= VOKALPREIS; L.genannt += c;
    var n = zaehle(c);
    leuteZeichnen(); L.phase = cpu ? 'cpu' : 'zeigt'; steuerZeichnen(); sichern();
    if (n > 0) {
      meldung((n === 1 ? 'One ' : n + '× ') + c + '!');
      aufdecken(c, function () {
        if (!versteckt().length) { geloest(L.dran, false); return; }
        if (cpu) folge(cpuSchritt, 900);
        else { L.phase = 'zug'; meldung(zugText(p)); steuerZeichnen(); sichern(); }
      });
    } else {
      klang.nein(); meldung('No ' + c + ' in there. Next player’s up.');
      if (cpu) sag(p, 'daneben');
      folge(function () { naechster(true); }, 1400);
    }
  }
  function aktTipp() {
    var p = L.sp[L.dran];
    if (L.phase !== 'zug' || animiert || rad.dreht) return;
    if (p.tipps <= 0) { toast(L.stufe === 'schwer' ? 'No hints on “Tricky.”' : 'No hints left for this puzzle.'); return; }
    var v = versteckt(); if (!v.length) return;
    var mit = v.filter(function (f) { return !istVokal(f.c); });
    var c = zufall(mit.length ? mit : v).c;
    p.tipps--; L.genannt += c; L.phase = 'zeigt'; steuerZeichnen(); sichern();
    meldung('🔎 Hint: the letter ' + c + ' is in there!');
    aufdecken(c, function () {
      if (!versteckt().length) { geloest(L.dran, false); return; }
      L.phase = 'zug'; steuerZeichnen(); sichern();
    });
  }

  /* ---- Lösen und Mitraten ---- */
  function loesenStart(wer, mitraten) {
    var slots = [];
    felder.forEach(function (f, i) { if (f.b && !istOffen(f.c)) slots.push(i); });
    eingabe = { wer: wer, slots: slots, werte: [], pos: 0, mitraten: !!mitraten };
    tafelZeichnen(); steuerZeichnen();
  }
  function aktLoesen() {
    if (L.phase !== 'zug' || animiert || rad.dreht) return;
    L.phase = 'loesen'; loesenStart(L.dran, false);
    meldung('✍️ The next letter goes in the yellow box.');
  }
  function taste(c) {
    if (eingabe) {
      if (c === '⌫') {
        if (eingabe.werte[eingabe.pos]) eingabe.werte[eingabe.pos] = '';
        else if (eingabe.pos > 0) { eingabe.pos--; eingabe.werte[eingabe.pos] = ''; }
      } else {
        eingabe.werte[eingabe.pos] = c;
        if (eingabe.pos < eingabe.slots.length - 1) eingabe.pos++;
      }
      klang.klick(); tafelZeichnen(); return;
    }
    if (!L) return;
    if (L.phase === 'mitlaut' && L.sp[L.dran].cpu == null) mitlautGewaehlt(c);
    else if (L.phase === 'vokal' && L.sp[L.dran].cpu == null) vokalGewaehlt(c);
  }
  function loesenAbbrechen() {
    var e = eingabe; eingabe = null; tafelZeichnen();
    if (e && e.mitraten) { meldung('Let’s keep going.'); steuerZeichnen(); weiterNach(); }
    else { L.phase = 'zug'; meldung(zugText(L.sp[L.dran])); steuerZeichnen(); }
  }
  function loesenOk() {
    var e = eingabe; if (!e) return;
    for (var k = 0; k < e.slots.length; k++) if (!e.werte[k]) { e.pos = k; tafelZeichnen(); toast('Some letters are still missing – yellow box first.'); return; }
    var richtig = e.slots.every(function (i, k) { return felder[i].c === e.werte[k]; });
    eingabe = null;
    if (richtig) { geloest(e.wer, e.mitraten); return; }
    tafelZeichnen(); tafelEl.classList.remove('rr-falsch'); void tafelEl.offsetWidth; tafelEl.classList.add('rr-falsch');
    klang.nein(); wackeln(150);
    if (e.mitraten) { meldung('😅 Not quite – let’s keep going.'); steuerZeichnen(); weiterNach(); }
    else { meldung('😅 Sorry, that’s not right. Next player’s up.'); steuerZeichnen(); folge(function () { naechster(true); }, 1400); }
  }
  function mitratenOeffnen() {
    stopp(); weissWartet = false;
    var m = [];
    L.sp.forEach(function (p, i) { if (p.cpu == null) m.push(i); });
    if (!m.length) { weiterNach(); return; }
    if (m.length === 1) { mitratenStart(m[0]); return; }
    zeigeOv('wer', '<h2>🙋 Who knows it?</h2><div class="rr-wahl">' + m.map(function (i) {
      return '<button type="button" data-wer="' + i + '"><i>' + L.sp[i].sym + '</i>' + esc(L.sp[i].name) + '</button>';
    }).join('') + '</div><button type="button" class="rr-k" data-a="werab">✖ Never mind</button>');
  }
  function mitratenStart(i) {
    loesenStart(i, true);
    meldung('🙋 ' + (istDu(L.sp[i]) ? 'You’re' : L.sp[i].name + ' is') + ' guessing – everyone else waits.');
  }
  function weissEs() {
    if (!L || L.fertig || eingabe || L.sp[L.dran].cpu == null) return;
    if (rad.dreht || animiert) { weissWartet = true; toast('🙋 You’re next – as soon as the wheel stops!'); return; }
    mitratenOeffnen();
  }

  /* ---- Gelöst, Spielende ---- */
  function geloest(wer, mitraten) {
    stopp(); wartet = null; weissWartet = false; eingabe = null;
    var p = L.sp[wer], gewinn = Math.max(p.runde, 500) + (mitraten ? 300 : 0);
    p.kasse += gewinn;
    L.sp.forEach(function (x) { x.runde = 0; });
    L.fertig = true; L.phase = 'ende'; L.genannt = ABC; L.letzt = { wer: wer, gewinn: gewinn, mitraten: !!mitraten };
    if (p.cpu == null) { S.zahlen.geloest++; L.mild = 0; if (mitraten) S.zahlen.mitgeraten++; } else L.mild++;
    sichern();
    tafelZeichnen(); tafelEl.classList.add('rr-geloest'); klang.fanfare(); wackeln(80);
    leuteZeichnen(wer); steuerZeichnen();
    meldung('🎉 ' + (istDu(p) ? 'You solved it!' : p.name + ' solved it!'));
    if (p.cpu != null) sag(p, 'loesen');
    setTimeout(function () { if (!dead && L && L.fertig && seite === 'spiel') zeigeGeloest(); }, 1500);
  }
  function zeigeGeloest() {
    var e = L.letzt, p = L.sp[e.wer], letztes = L.nr + 1 >= L.laenge;
    zeigeOv('geloest', '<h2>🎉 ' + (istDu(p) ? 'Solved!' : esc(p.name) + ' solved it!') + '</h2>' +
      '<div class="rr-loesung">' + esc(RAETSEL[L.rid].t) + '</div>' +
      '<p>' + p.sym + ' <b>+' + fmt(e.gewinn) + ' coins</b> into ' + (istDu(p) ? 'your' : esc(p.name) + '’s') + ' bank' + (e.mitraten ? ' <small>(incl. 300-coin guess-along bonus)</small>' : '') + '</p>' +
      '<button type="button" class="rr-k rr-gruen" data-a="weiter">' + (letztes ? '🏆 See results' : '▶ Next puzzle') + '</button>');
  }
  function weiterNachGeloest() {
    hideOv(); tafelEl.classList.remove('rr-geloest');
    L.nr++;
    if (L.nr >= L.laenge) spielEnde(); else naechstesRaetsel();
  }
  function spielEnde() {
    if (!L) return;
    stopp(); wartet = null; weissWartet = false; eingabe = null; rad.fertig = null;
    var rang = L.sp.slice().sort(function (a, b) { return b.kasse - a.kasse; });
    var menschen = L.sp.filter(function (p) { return p.cpu == null; });
    var summe = menschen.reduce(function (s, p) { return s + p.kasse; }, 0);
    var gewonnen = rang[0].cpu == null && rang[0].kasse > 0;
    var mitmach = 300 * menschen.length, sieg = gewonnen ? 1000 : 0, tag = S.tag !== heute() ? 500 : 0;
    var gesamt = summe + mitmach + sieg + tag;
    S.tag = heute(); S.taler += gesamt; S.verdient += gesamt; S.zahlen.spiele++; if (gewonnen) S.zahlen.siege++;
    var teile = ['Bank ' + fmt(summe), 'for playing +' + fmt(mitmach)];
    if (sieg) teile.push('Win +' + fmt(sieg));
    if (tag) teile.push('first game today +500');
    var h = '<h2>' + (gewonnen ? '🏆 ' + (istDu(rang[0]) ? 'You won!' : esc(rang[0].name) + ' wins!') : rang[0].kasse > 0 ? '🎡 ' + esc(rang[0].name) + ' was ahead this time' : '🎡 Game over') + '</h2><div class="rr-podest">' +
      rang.map(function (p, i) { return '<div' + (i === 0 ? ' class="rr-erster"' : '') + '><i>' + ['🥇', '🥈', '🥉'][i] + '</i>' + p.sym + ' ' + esc(p.name) + '<span>🪙 ' + fmt(p.kasse) + '</span></div>'; }).join('') + '</div>' +
      '<p>🎪 For your fair: <b>+' + fmt(gesamt) + ' coins</b><br><small>' + teile.join(' · ') + '</small></p>' +
      '<button type="button" class="rr-k rr-gruen" data-a="endeRummel">🎪 To your fair</button><button type="button" class="rr-k" data-a="endeNochmal">🎡 Play again</button>';
    L = null; sichern();
    zeigeOv('ende', h); klang.fanfare();
    if (opts.onNext) { try { opts.onNext(); } catch (e) {} }
  }

  /* ---- Die Computer-Mitspieler ---- */
  function cpuSchritt() {
    if (!L || L.fertig) return;
    var p = L.sp[L.dran]; if (p.cpu == null) return;
    L.phase = 'cpu'; steuerZeichnen();
    var basis = L.stufe === 'leicht' ? 0.82 : L.stufe === 'normal' ? 0.68 : 0.56;
    var schwelle = Math.min(0.93, basis + 0.06 * Math.min(3, L.mild));   /* lag ein Mensch zuletzt hinten, lassen sie sich mehr Zeit */
    var mu = mitlauteUebrig(), vu = vokaleUebrig(), ant = anteilOffen();
    /* erst lösen, wenn die Menschen in diesem Rätsel schon einmal dran waren (außer die Tafel ist fast voll) */
    if (ant >= schwelle && (L.mz > 0 || ant >= 0.9) || !mu && (!vu || p.runde < VOKALPREIS)) { sag(p, 'loesen'); folge(function () { geloest(L.dran, false); }, 1300); return; }
    if (vu && p.runde >= VOKALPREIS && (!mu || Math.random() < 0.3)) {
      var drin = [];
      versteckt().forEach(function (f) { if (istVokal(f.c) && drin.indexOf(f.c) < 0) drin.push(f.c); });
      var c = drin.length && Math.random() < (L.stufe === 'schwer' ? 0.85 : 0.65) ? zufall(drin) : VHAEUFIG.split('').filter(function (x) { return !istOffen(x); })[0];
      if (c) { sag(p, null, 'I’ll buy a vowel: ' + c + '.'); L.phase = 'cpu'; folge(function () { vokalGewaehlt(c); }, 1000); return; }
    }
    sag(p, 'dreh');
    folge(function () { drehen(radErgebnis, S.einst.tempo === 'flott'); }, 700);
  }
  function cpuMitlaut() {
    var p = L.sp[L.dran], treff = L.stufe === 'leicht' ? 0.3 : L.stufe === 'normal' ? 0.45 : 0.6, drin = [], c;
    versteckt().forEach(function (f) { if (!istVokal(f.c) && drin.indexOf(f.c) < 0) drin.push(f.c); });
    if (drin.length && Math.random() < treff) c = zufall(drin);
    else { var frei = HAEUFIG.split('').filter(function (x) { return !istOffen(x); }); c = zufall(frei.slice(0, 3)); }
    sag(p, null, 'One ' + c + ', please!');
    folge(function () { mitlautGewaehlt(c); }, 900);
  }

  /* ---- Rummel ausbauen ---- */
  function zeigeLaden() {
    var P = platzInfo(S.platz), h = '<h2>🎪 ' + esc(platzName(S.platz)) + '</h2><p>🪙 You have <b>' + fmt(S.taler) + ' coins</b>. What should go in your fair?</p>';
    if (S.gekauft.length >= P.dinge.length) h = '<h2>🎉 ' + esc(platzName(S.platz)) + ' is complete!</h2><p>Everything’s built. On to the next fairground!</p>' +
      knopf('platzWeiter', '➡ On ' + esc(zumPlatz(S.platz + 1)), 'rr-gruen');
    h += '<div class="rr-liste">';
    P.dinge.forEach(function (d, i) {
      var hat = S.gekauft.indexOf(i) >= 0, pr = dingPreis(S.platz, i), kann = S.taler >= pr;
      h += '<div class="rr-ding' + (hat ? ' rr-hat' : '') + '"><i>' + d[1] + '</i><div><b>' + esc(d[2]) + '</b><small>' + (hat ? 'Already built ✓' : fmt(pr) + ' coins') + '</small></div>' +
        (hat ? '' : '<button type="button" class="rr-k' + (kann ? ' rr-gruen' : ' rr-aus') + '" data-kauf="' + i + '">' + (kann ? '🔨 Build' : 'Need ' + fmt(pr - S.taler)) + '</button>') + '</div>';
    });
    h += '</div><button type="button" class="rr-k" data-a="zu">Close</button>';
    var box = ovArt === 'laden' && ovEl.querySelector('.rr-box'), oben = box ? box.scrollTop : 0;
    zeigeOv('laden', h);
    if (oben) ovEl.querySelector('.rr-box').scrollTop = oben;
  }
  function kaufen(i) {
    var P = platzInfo(S.platz), pr = dingPreis(S.platz, i);
    if (S.gekauft.indexOf(i) >= 0) return;
    if (S.taler < pr) { toast('You still need ' + fmt(pr - S.taler) + ' coins – play another round!'); return; }
    S.taler -= pr; S.gekauft.push(i); neuDing = i; neuT = 0;
    klang.fanfare(); wackeln(60); sichern(); hideOv(); zeigeSeite('menue');
    toast(P.dinge[i][1] + ' ' + P.dinge[i][2] + ' – built! 🎉');
    if (S.gekauft.length >= P.dinge.length) setTimeout(function () { if (!dead) zeigePlatzFertig(); }, 2200);
  }
  function zeigePlatzFertig() {
    var n = S.platz + 1;
    zeigeOv('platz', '<h2>🎉 ' + esc(platzName(S.platz)) + ' is complete!</h2><p>Everything’s built and the crowds love it. On to the next fairground: <b>' + platzInfo(n).sym + ' ' + esc(platzName(n)) + '</b>!</p>' +
      '<button type="button" class="rr-k rr-gruen" data-a="platzWeiter">➡ On ' + esc(zumPlatz(n)) + '</button><button type="button" class="rr-k" data-a="zu">Look around a bit longer</button>');
  }

  /* ---- Mehr, Hilfe, Zahlen ---- */
  function knopf(a, t, cls) { return '<button type="button" class="rr-k' + (cls ? ' ' + cls : '') + '" data-a="' + a + '">' + t + '</button>'; }
  function zeigeMehr() {
    var alt = null; try { alt = localStorage.getItem(KEY + '-alt'); } catch (e) {}
    var h = '<h2>☰ More</h2>';
    if (startDa()) h += knopf('heim', '🏠 Start screen'); else if (opts.heim) h += knopf('heim', '🏠 All games');
    if (seite === 'spiel') h += knopf('zummenue', '🎪 To your fair (game stays saved)');
    h += knopf('hilfe', '❓ How to play') + knopf('zahlen', '📊 My stats') + knopf('ton', S.einst.ton ? '🔊 Sound is on' : '🔇 Sound is off') +
      knopf('tempo', S.einst.tempo === 'flott' ? '🐇 Others play fast' : '🐢 Others play slowly') + knopf('wackeln', S.einst.wackeln ? '📳 Vibration is on' : '📴 Vibration is off');
    if (L) h += knopf('aufgeben', '🏁 End game now');
    h += knopf('vonvorn', '♻️ Start over from scratch');
    if (alt) h += knopf('zurueckholen', '↩️ Restore old progress');
    h += knopf('zu', 'Keep playing', 'rr-gruen');
    zeigeOv('mehr', h);
  }
  function zeigeHilfe() {
    zeigeOv('hilfe', '<h2>❓ How to play</h2><ul class="rr-hilfe">' +
      '<li>🎡 <b>Spin the wheel:</b> If it stops on a number, pick a <b>consonant</b> (any letter except A, E, I, O, U). Each time it appears, you win that many coins.</li>' +
      '<li>🅰️ <b>Vowels</b> (the blue keys) cost ' + VOKALPREIS + ' coins from this round’s winnings.</li>' +
      '<li>💡 <b>Solve:</b> If you know it, just type the missing letters. Letters already showing are grayed out – they won’t appear in the gaps.</li>' +
      '<li>💥 <b>Bankrupt:</b> you lose this round’s coins. 😴 <b>Lose a turn:</b> next player’s up. 🍀 <b>Four-leaf clover:</b> one miss is free.</li>' +
      '<li>🔎 <b>Hint:</b> reveals one letter – 3 per puzzle on “Relaxed,” 1 on “Normal.”</li>' +
      '<li>🙋 During the computer players’ turns, you can tap <b>“I know it!”</b> anytime. If you’re wrong, nothing happens.</li>' +
      '<li>🏦 Whoever solves a puzzle puts their round coins (at least 500) in the <b>bank</b>.</li>' +
      '<li>🎪 After the game, your coins go to your <b>fair</b>. Build booths, a carousel and a Ferris wheel – whatever you build stays forever.</li></ul>' +
      knopf('zu', 'Got it!', 'rr-gruen'));
  }
  function zeigeZahlen() {
    var z = S.zahlen;
    function zl(a, b) { return '<div><span>' + a + '</span><b>' + b + '</b></div>'; }
    zeigeOv('zahlen', '<h2>📊 My stats</h2><div class="rr-zahlen">' + zl('🎡 Games', fmt(z.spiele)) + zl('🏆 Won', fmt(z.siege)) + zl('💡 Puzzles solved', fmt(z.geloest)) +
      zl('🙋 Correct guess-alongs', fmt(z.mitgeraten)) + zl('🪙 Coins earned', fmt(S.verdient)) + zl('🎪 Fairs completed', fmt(S.platz)) + zl('📜 Puzzles in the game', fmt(RAETSEL.length)) + '</div>' +
      knopf('zu', 'Close', 'rr-gruen'));
  }
  function zeigeWillkommen() {
    zeigeOv('willkommen', '<h2>🎡 Welcome to Puzzle Wheel!</h2><ul class="rr-hilfe">' +
      '<li>🎡 <b>Spin the wheel</b> and guess a letter – every hit earns coins.</li>' +
      '<li>💡 Know the answer? Tap <b>Solve</b>.</li>' +
      '<li>🙋 When it’s someone else’s turn, you can shout <b>“I know it!”</b> anytime.</li>' +
      '<li>🎪 Use your coins to build your own <b>fairground</b>: booths, a carousel, a Ferris wheel. Whatever you build stays forever.</li></ul>' +
      knopf('willkommenLos', '▶ Let’s go!', 'rr-gruen'));
  }

  /* ---- Knöpfe ---- */
  function aktion(a) {
    if (a !== 'zu' && a !== 'mehr') klang.klick();
    switch (a) {
      case 'mehr': zeigeMehr(); break;
      case 'zu': if (ovArt === 'willkommen') { S.gesehen.willkommen = true; sichern(); } if (ovArt === 'setup') wahl = null; hideOv(); break;
      case 'willkommenLos': S.gesehen.willkommen = true; sichern(); hideOv(); zeigeSetup(); break;
      case 'zurueck': case 'zummenue': zumMenue(); break;
      case 'spielen': if (L) weiterspielen(); else zeigeSetup(); break;
      case 'neu': zeigeOv('neu', '<h2>🆕 New game?</h2><p>The current game will end. Anything already in the banks still goes to your fair.</p>' + knopf('aufgebenNeu', '🏁 Yes, end it and start over', 'rr-gruen') + knopf('zu', 'No, keep playing')); break;
      case 'aufgeben': zeigeOv('aufgeben', '<h2>🏁 End the game?</h2><p>Anything already in the banks still goes to your fair.</p>' + knopf('aufgebenJa', '🏁 Yes, end it now', 'rr-gruen') + knopf('zu', 'No, keep playing')); break;
      case 'aufgebenJa': case 'aufgebenNeu': hideOv(); spielEnde(); break;
      case 'laden': zeigeLaden(); break;
      case 'hilfe': zeigeHilfe(); break;
      case 'zahlen': zeigeZahlen(); break;
      case 'los': neuesSpiel(); break;
      case 'drehen': aktDrehen(); break;
      case 'vokal': aktVokal(); break;
      case 'loesen': aktLoesen(); break;
      case 'tipp': aktTipp(); break;
      case 'vokalzurueck': if (L && L.phase === 'vokal') { L.phase = 'zug'; meldung(zugText(L.sp[L.dran])); steuerZeichnen(); } break;
      case 'loesenab': loesenAbbrechen(); break;
      case 'loesenok': loesenOk(); break;
      case 'weiss': weissEs(); break;
      case 'werab': hideOv(); steuerZeichnen(); weiterNach(); break;
      case 'weiter': weiterNachGeloest(); break;
      case 'endeRummel': hideOv(); zeigeSeite('menue'); break;
      case 'endeNochmal': hideOv(); zeigeSeite('menue'); zeigeSetup(); break;
      case 'heim': sichern(); hideOv(); if (!zumStart() && opts.heim) opts.heim(); break;
      case 'ton': S.einst.ton = !S.einst.ton; sichern(); zeigeMehr(); break;
      case 'tempo': S.einst.tempo = S.einst.tempo === 'flott' ? 'normal' : 'flott'; sichern(); zeigeMehr(); break;
      case 'wackeln': S.einst.wackeln = !S.einst.wackeln; sichern(); zeigeMehr(); break;
      case 'vonvorn': zeigeOv('vonvorn', '<h2>♻️ Start over completely?</h2><p>Your fair, coins and stats go back to zero. Don’t worry: your old progress is saved and can be restored under “☰ More.”</p>' + knopf('vonvornJa', '♻️ Yes, start over', 'rr-rot') + knopf('zu', 'No, better not')); break;
      case 'vonvornJa':
        try { localStorage.setItem(KEY + '-alt', JSON.stringify(S)); } catch (e) {}
        stopp(); wartet = null; eingabe = null; rad.fertig = null; S = neuerStand(); S.gesehen.willkommen = true; L = null; sichern(); hideOv(); zeigeSeite('menue'); toast('♻️ Fresh start – have fun!'); break;
      case 'zurueckholen':
        try { var alt = JSON.parse(localStorage.getItem(KEY + '-alt') || 'null'); if (alt && alt.v) { stopp(); wartet = null; eingabe = null; rad.fertig = null; S = ergaenzen(alt); L = S.lauf; if (L) felder = tafelFelder(RAETSEL[L.rid].t); sichern(); hideOv(); zeigeSeite('menue'); toast('↩️ Your old progress is back.'); } } catch (e) {}
        break;
      case 'platzWeiter': S.platz++; S.gekauft = []; neuDing = -1; besucher = []; sichern(); hideOv(); zeigeSeite('menue'); toast(platzInfo(S.platz).sym + ' Welcome to ' + aufDemPlatz(S.platz) + '!'); break;
    }
  }
  function weiterspielen() {
    if (!L) return;
    felder = tafelFelder(RAETSEL[L.rid].t);
    zeigeSeite('spiel');
    tafelZeichnen(); katZeichnen(); leuteZeichnen(); steuerZeichnen();
    if (L.fertig) { tafelEl.classList.add('rr-geloest'); zeigeGeloest(); return; }
    if (wartet) { weiterNach(); return; }
    if (rad.dreht || animiert) return;
    if (L.phase === 'mitlaut' && L.sp[L.dran].cpu == null) { meldung('🎯 ' + fmt(L.wert) + ' coins per letter! Which consonant?'); steuerZeichnen(); return; }
    zugStart();
  }
  root.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a],[data-t],[data-w],[data-kauf],[data-wer],[data-i]');
    if (!b || !root.contains(b) || b.disabled) return;
    if (b.hasAttribute('data-t')) { taste(b.getAttribute('data-t')); return; }
    if (b.hasAttribute('data-w')) { wahlSetzen(b.getAttribute('data-w')); return; }
    if (b.hasAttribute('data-kauf')) { kaufen(+b.getAttribute('data-kauf')); return; }
    if (b.hasAttribute('data-wer')) { hideOv(); mitratenStart(+b.getAttribute('data-wer')); return; }
    if (b.hasAttribute('data-i')) {
      if (eingabe) { var k = eingabe.slots.indexOf(+b.getAttribute('data-i')); if (k >= 0) { eingabe.pos = k; tafelZeichnen(); } }
      return;
    }
    aktion(b.getAttribute('data-a'));
  });
  radCanvas.addEventListener('click', function () { if (L && !L.fertig && L.phase === 'zug' && L.sp[L.dran].cpu == null && !eingabe) aktDrehen(); });
  rCanvas.addEventListener('click', function () { if (ovEl.hidden) zeigeLaden(); });

  /* ---- Startbildschirm (12.12.2026): gemeinsamer Baukasten im Rummel-Look ---- */
  var startBild = null;
  function radSvg() {
    var F = ['#ff4d6d', '#ffd23f', '#3cc0ff', '#7ad65a', '#b66bff', '#ff9a3d'], h = '', i, cx = 70, cy = 62, r = 50;
    for (i = 0; i < 12; i++) {
      var a0 = (i / 12) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / 12) * Math.PI * 2 - Math.PI / 2;
      h += '<path d="M' + cx + ' ' + cy + 'L' + (cx + r * Math.cos(a0)).toFixed(1) + ' ' + (cy + r * Math.sin(a0)).toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + (cx + r * Math.cos(a1)).toFixed(1) + ' ' + (cy + r * Math.sin(a1)).toFixed(1) + 'Z" fill="' + F[i % 6] + '" stroke="#5a1f3a" stroke-width="1.6"/>';
    }
    var b = '';
    for (i = 0; i < 16; i++) { var a = (i / 16) * Math.PI * 2; b += '<circle cx="' + (cx + 55 * Math.cos(a)).toFixed(1) + '" cy="' + (cy + 55 * Math.sin(a)).toFixed(1) + '" r="2.8" fill="#fff6b0"/>'; }
    return '<svg viewBox="0 0 140 142" aria-hidden="true">' +
      '<path d="M70 66 46 134M70 66l24 68" stroke="#5a1f3a" stroke-width="10" stroke-linecap="round"/><path d="M70 66 46 134M70 66l24 68" stroke="#c0703a" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="34" y="130" width="72" height="10" rx="5" fill="#c0703a" stroke="#5a1f3a" stroke-width="3"/>' +
      '<circle cx="70" cy="62" r="56" fill="#ffcf4a" stroke="#5a1f3a" stroke-width="3"/>' + h + b +
      '<circle cx="70" cy="62" r="11" fill="#ffcf4a" stroke="#5a1f3a" stroke-width="3"/><circle cx="70" cy="62" r="4" fill="#fff6b0"/>' +
      '<path d="M70 18 61 2h18z" fill="#ff3b3b" stroke="#5a1f3a" stroke-width="3" stroke-linejoin="round"/>' +
      '</svg>';
  }
  function startKacheln() {
    if (!S.gesehen.willkommen) return [];
    var P = platzInfo(S.platz);
    return [
      { sym: '🎪', text: 'Fair', unter: S.gekauft.length + ' of 10 built', fn: function () { aktion('laden'); }, farbe: ['#ffd65c', '#f4a21f', '#b56c10'], titel: 'Build up your fairground' },
      L ? { sym: '🆕', text: 'New game', unter: 'with other people', fn: function () { aktion('neu'); }, farbe: ['#7cd4ff', '#2f8fe0', '#1a5aa0'], titel: 'Start a new game' }
        : { sym: '📊', text: 'Stats', unter: fmt(S.zahlen.siege) + ' won', fn: function () { aktion('zahlen'); }, farbe: ['#7cd4ff', '#2f8fe0', '#1a5aa0'], titel: 'Your stats' },
      { sym: '❓', text: 'How to play', unter: 'quick guide', fn: function () { aktion('hilfe'); }, farbe: ['#8fe08a', '#45b04a', '#2a7a2e'], titel: 'Game rules' },
      { sym: '⚙️', text: 'Settings', unter: 'Sound, speed', fn: function () { aktion('mehr'); }, farbe: ['#e0a8ff', '#a45ae0', '#6a32a8'], titel: 'Sound, speed and more' }
    ];
  }
  function zeigeStartbild() {
    if (!window.SpielStartbild || opts.ohneStartbild || startBild) return;
    root.classList.add('rr-imstart'); groesse();
    var P = platzInfo(S.platz);
    startBild = window.SpielStartbild.zeige(root, {
      hintergrund: 'demo', z: 30, klasse: 'sb-raetsel', css: START_CSS,
      welt: { a: '#7a2ea0', b: '#2a0f45', c: '#ff8bf0', h: '#ffd23f', g: ['#ffe680', '#ffa41b'], l: ['#ff6b8a', '#e0244f', '#9a1035'] },
      titel: 'Puzzle|Wheel'.split('|').filter(Boolean), titelGroesse: [54],
      figurHtml: radSvg(),
      unter: 'Spin the wheel, guess letters, solve puzzles – and build your own fair!',
      pillen: [{ sym: '🪙', wert: fmt(S.taler), titel: 'Your coins' }],
      heim: opts.heim ? function () { sichern(); opts.heim(); } : null,
      haupt: { text: L ? 'Keep playing' : 'Play', unter: L ? 'Puzzle ' + (L.nr + 1) + ' of ' + L.laenge : P.sym + ' ' + platzName(S.platz) + ' · ' + S.gekauft.length + ' of 10 built',
        fn: function () { if (!S.gesehen.willkommen) return; aktion('spielen'); } },
      kacheln: startKacheln(),
      beimZu: function () { startBild = null; root.classList.remove('rr-imstart'); groesse(); if (seite === 'menue') menueZeichnen(); if (!S.gesehen.willkommen && ovEl.hidden) zeigeWillkommen(); }
    });
  }
  /* 12.12.: Zurück und 🏠 im Spiel führen zum Startbildschirm – dort weiterspielen oder etwas anderes wählen (sein Wunsch) */
  function startDa() { return !!window.SpielStartbild && !(opts && opts.ohneStartbild); }
  function zumStart() {
    if (dead || startBild || !startDa()) return false;
    if (seite === 'spiel') zumMenue();   /* das Rätsel bleibt gemerkt – „Weiterspielen“ holt es zurück */
    else if (!ovEl.hidden && ovArt !== 'willkommen') hideOv();
    sichern(); zeigeStartbild(); return !!startBild;
  }
  var START_CSS = '' +
    '.rr-imstart .rr-kopf,.rr-imstart .rr-menuunten,.rr-imstart .rr-toast{display:none!important}' +
    /* Leuchtschild mit Lämpchen-Rand um den Schriftzug */
    '.sb-raetsel .sb-logo{padding:12px 24px 16px;border-radius:24px;background:radial-gradient(120% 120% at 50% 0%,#a2337f,#5a1450);box-shadow:0 0 0 5px #ffcf4a,0 0 0 8px #5a1f3a,0 9px 0 8px #3a0f30,0 16px 30px rgba(0,0,0,.45);' +
      'outline:5px dotted #fff6b0;outline-offset:-10px;animation:sbLogo .7s cubic-bezier(.2,1.5,.4,1) .12s both,sbLampen 1.1s steps(2) 1s 14}' +
    '@keyframes sbLampen{50%{outline-color:#ffcf4a}}' +
    '.sb-raetsel .sb-unter{margin-top:22px}' +
    /* Jahrmarkt-Schilder: Goldrahmen, Lämpchen in den Ecken */
    '.sb-raetsel .sb-kachel{background:radial-gradient(circle at 9px 9px,#fff6b0 2.6px,rgba(0,0,0,0) 3.4px),radial-gradient(circle at calc(100% - 9px) 9px,#fff6b0 2.6px,rgba(0,0,0,0) 3.4px),' +
      'radial-gradient(circle at 9px calc(100% - 9px),#fff6b0 2.6px,rgba(0,0,0,0) 3.4px),radial-gradient(circle at calc(100% - 9px) calc(100% - 9px),#fff6b0 2.6px,rgba(0,0,0,0) 3.4px),linear-gradient(var(--k1),var(--k2));' +
      'box-shadow:0 0 0 3px #ffcf4a,0 0 0 5px #5a1f3a,0 6px 0 5px #3a0f30,0 10px 16px rgba(0,0,0,.35);border-radius:14px;padding-left:16px}' +
    '.sb-raetsel .sb-kacheln{gap:16px;padding:4px 6px 2px}' +
    '.sb-raetsel .sb-kachel:active{transform:translateY(3px);box-shadow:0 0 0 3px #ffcf4a,0 0 0 5px #5a1f3a,0 2px 0 5px #3a0f30}' +
    '.sb-raetsel .sb-ks{background:rgba(255,255,255,.3);border-radius:50%}' +
    '.sb-raetsel .sb-heim,.sb-raetsel .sb-pille{background:rgba(42,15,69,.75);border-color:rgba(255,207,74,.55)}' +
    '.sb-raetsel .sb-figur svg{width:140px;height:142px}' +
    '.sb-raetsel .sb-maskott{height:146px}' +
    '.sb-kurz.sb-raetsel .sb-figur svg{width:100px;height:102px}' +
    '.sb-kurz.sb-raetsel .sb-maskott{height:106px}' +
    '.sb-quer.sb-raetsel .sb-figur svg{width:72px;height:74px}' +
    '.sb-quer.sb-raetsel .sb-maskott{height:78px}' +
    '.sb-quer.sb-raetsel .sb-logo{padding:8px 16px 11px}';

  /* ---- Größe ---- */
  function groesse() {
    var W = root.clientWidth, H = root.clientHeight;
    if (!W || !H) return;
    quer = W >= 560 && W > H * 1.05;
    var hoch = quer && H >= 520;   /* quer mit genug Höhe: Tafel oben über die ganze Breite */
    root.classList.toggle('rr-quer', quer);
    root.classList.toggle('rr-quer-hoch', hoch);
    root.classList.toggle('rr-quer-eng', quer && !hoch && W < 900);
    root.classList.toggle('rr-schmal', W < 400);
    var kurz = quer ? H < 430 : H < 700;
    root.classList.toggle('rr-kurz', kurz);
    var tw = hoch ? Math.min(W, 1280) - 16 : quer ? (W < 900 ? W * 0.5 - 14 : W * 0.555 - 16) : W - 16;
    var fw = Math.max(18, Math.min(64, Math.floor((tw - 12 - 33) / 12)));
    var fhMax = hoch ? (H - 52) * 0.3 / 4 : quer ? (H - 52) * 0.36 / 4 : H * (kurz ? 0.047 : 0.058);
    var fh = Math.max(20, Math.min(Math.round(fw * 1.3), Math.floor(fhMax)));
    if (hoch) fw = Math.min(fw, Math.round(fh * 1.25));
    var th = hoch ? Math.max(27, Math.min(46, Math.floor((H - 52) * 0.075))) : quer ? Math.max(27, Math.min(46, Math.floor((H - 52) * 0.09))) : Math.max(34, Math.min(50, Math.floor(H * 0.056)));
    root.style.setProperty('--fw', fw + 'px');
    root.style.setProperty('--fh', fh + 'px');
    root.style.setProperty('--ff', Math.round(Math.min(fw * 0.85, fh * 0.66)) + 'px');
    root.style.setProperty('--th', th + 'px');
    root.style.setProperty('--sh', (36 + 4 * th + 15 + 8) + 'px');
  }

  /* ---- Schleife ---- */
  var raf = 0, letzt = 0, sichtbar = document.visibilityState !== 'hidden';
  /* Akku-Schonung (12.12.2026): dreht sich das Rad, 60 Bilder pro Sekunde; steht es, blinken nur die Lämpchen – dafür reichen 10;
     auf dem Rummelplatz 30. Gleich nach dem Antippen immer flüssig. So bleibt das Handy kühl. */
  var akkuT = 0, akkuFinger = -1e9;
  function akkuTipp() { akkuFinger = performance.now(); }
  ['pointerdown', 'pointermove'].forEach(function (n) { root.addEventListener(n, akkuTipp, { capture: true, passive: true }); });
  function akkuRuhe(now) {
    var fps = rad.dreht || now - akkuFinger < 800 ? 60 : seite === 'spiel' && !(rad.blink > 0) ? 10 : 30;
    if (akkuT && now - akkuT < 1000 / fps - 4) return true;
    akkuT = now; return false;
  }
  function schleife(now) {
    raf = 0; if (dead) return;
    if (!root.isConnected) { sichern(); return; }   /* gerade nicht zu sehen (z. B. anderer Bereich in einer App): ruhen, bis resume() kommt */
    if (akkuRuhe(now)) { if (sichtbar) raf = requestAnimationFrame(schleife); return; }
    var dt = letzt ? Math.min(0.05, (now - letzt) / 1000) : 0.016; letzt = now; zeit += dt;
    try {
      radSchritt(dt); if (rad.blink > 0) rad.blink -= dt;
      if (seite === 'spiel') radZeichnen(); else rummelZeichnen(dt);
    } catch (e) { try { console.error(e); } catch (e2) {} }
    if (sichtbar) raf = requestAnimationFrame(schleife);
  }
  function weiterlaufen() { if (!raf && !dead && sichtbar) { letzt = 0; raf = requestAnimationFrame(schleife); } }
  function sichtWechsel() { sichtbar = document.visibilityState !== 'hidden'; if (!sichtbar) { sichern(); if (raf) { cancelAnimationFrame(raf); raf = 0; } } else weiterlaufen(); }
  document.addEventListener('visibilitychange', sichtWechsel);
  function beimVerlassen() { if (!dead) sichern(); }
  window.addEventListener('pagehide', beimVerlassen);
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(function () { groesse(); }); ro.observe(root); } else window.addEventListener('resize', groesse);

  /* ---- Start ---- */
  zeigeSeite('menue');
  zeigeStartbild();
  if (ersterStart && !startBild) zeigeWillkommen();
  sichern();
  weiterlaufen();

  function back() {
    if (startBild) return false;   /* Startbildschirm: die Seite darf gehen */
    if (!ovEl.hidden) {
      if (ovArt === 'geloest') { weiterNachGeloest(); return true; }
      if (ovArt === 'ende') { hideOv(); zeigeSeite('menue'); return true; }
      if (ovArt === 'wer') { hideOv(); steuerZeichnen(); weiterNach(); return true; }
      if (ovArt === 'willkommen') { S.gesehen.willkommen = true; sichern(); }
      if (ovArt === 'setup') wahl = null;
      hideOv(); return true;
    }
    if (eingabe) { loesenAbbrechen(); return true; }
    if (L && L.phase === 'vokal' && seite === 'spiel') { L.phase = 'zug'; meldung(zugText(L.sp[L.dran])); steuerZeichnen(); return true; }
    if (seite === 'spiel') { if (!zumStart()) zumMenue(); return true; }
    return zumStart();
  }
  return {
    destroy: function () {
      sichern(); dead = true; stopp(); if (raf) cancelAnimationFrame(raf); if (startBild) { var sb1 = startBild; startBild = null; sb1.zu(true); }
      if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', sichtWechsel); window.removeEventListener('pagehide', beimVerlassen);
      if (root.parentNode) root.parentNode.removeChild(root);
    },
    back: back,
    zumStart: zumStart,
    busy: function () { return false; },   /* Spiele bremsen nie ein Update */
    pause: function () { sichern(); if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    resume: function () { groesse(); if (seite === 'menue') menueZeichnen(); else if (wartet && !eingabe && ovArt !== 'wer') weiterNach(); weiterlaufen(); },
    _pruef: function () {   /* nur für die Testseite */
      return {
        S: function () { return S; }, L: function () { return L; }, felder: function () { return felder; }, rad: rad, seite: function () { return seite; },
        taler: function (x) { S.taler += x; sichern(); if (seite === 'menue') menueZeichnen(); },
        ergebnis: function (v) { rad.dreht = false; rad.fertig = null; rad.wert = v; radErgebnis(v); },
        raetsel: function (id) { L.rid = id; L.genannt = ''; felder = tafelFelder(RAETSEL[id].t); tafelZeichnen(); katZeichnen(); },
        taste: taste, aktion: aktion, mitspielen: function () { return wartet; },
        menschDran: function () { stopp(); wartet = null; weissWartet = false; eingabe = null; rad.fertig = null; rad.dreht = false; hideOv(); L.fertig = false; L.dran = 0; if (seite !== 'spiel') { zeigeSeite('spiel'); tafelZeichnen(); katZeichnen(); } zugStart(); },
        cpuAnsicht: function () { stopp(); wartet = null; eingabe = null; L.dran = L.sp.length - 1; L.phase = 'cpu'; leuteZeichnen(); steuerZeichnen(); }
      };
    }
  };
}

window.RaetselRad = { start: start, _kern: { RAETSEL: RAETSEL, KATS: KATS, umbrechen: umbrechen, pruefeAlleRaetsel: pruefeAlleRaetsel, platzName: platzName, dingPreis: dingPreis } };
})();
