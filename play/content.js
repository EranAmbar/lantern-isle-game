// Villagers, stories and conversations. In every question the first answer is the right one; the game shuffles them.
// If you change any spoken words here, run tools/make-audio-en.py again so the recordings match.
(function (root) {
  // Looks: skin, hair colour, hair style, and extras, close to the portraits in people/. The small figures on the island wear them.
  const VILLAGERS = [
    { id: 'Orla', v: 'f', skin: 0, hc: '#7a4526', hair: 'long', cloth: '#2b4c58', extra: [] },
    { id: 'Bram', v: 'm', skin: 2, hc: '#3d2a20', hair: 'crop', cloth: '#5a3a2c', extra: ['beard'] },
    { id: 'Tilda', v: 'f', skin: 3, hc: '#17161a', hair: 'bun', cloth: '#2a3440', extra: ['earrings'] },
    { id: 'Otis', v: 'm', skin: 4, hc: '#b9b4ad', hair: 'crop', cloth: '#6b4a42', extra: [] },
    { id: 'Maeve', v: 'f', skin: 0, hc: '#b3a58f', hair: 'bob', cloth: '#5c3040', extra: [] },
    { id: 'Hugo', v: 'm', skin: 1, hc: '#17161a', hair: 'curly', cloth: '#24365e', extra: ['beard'] },
    { id: 'Pearl', v: 'f', skin: 4, hc: '#2a2523', hair: 'curly', cloth: '#b98d6c', extra: ['earrings'] },
    { id: 'Silas', v: 'm', skin: 0, hc: '#a89c8c', hair: 'short', cloth: '#2b4c58', extra: [] },
    { id: 'Ivy', v: 'f', skin: 1, hc: '#17161a', hair: 'long', cloth: '#3f4650', extra: [] },
    { id: 'Rufus', v: 'm', skin: 1, hc: '#6e5138', hair: 'short', cloth: '#3f4650', extra: [] },
    { id: 'Nell', v: 'f', skin: 2, hc: '#8f8377', hair: 'pixie', cloth: '#2f4a3a', extra: [] },
    { id: 'Arlo', v: 'm', skin: 4, hc: '#17161a', hair: 'crop', cloth: '#c9b9a6', extra: ['beard'] },
    { id: 'Greta', v: 'f', skin: 0, hc: '#b08a5a', hair: 'long', cloth: '#6b5a35', extra: [] },
    { id: 'Emil', v: 'm', skin: 1, hc: '#2b2422', hair: 'swept', cloth: '#7b7284', extra: [] },
    { id: 'Dora', v: 'f', skin: 3, hc: '#4a382c', hair: 'curly', cloth: '#5c3040', extra: ['earrings'] },
    { id: 'Magnus', v: 'm', skin: 1, hc: '#3a302a', hair: 'short', cloth: '#3b3a55', extra: ['moustache'] },
  ];
  // Used only in the check-up, so practice never teaches them.
  const CHECK_NAMES = ['Robin', 'Ellis', 'Quinn', 'Morgan', 'Avery', 'Rowan', 'Sasha', 'Jamie', 'Casey', 'Reese', 'Marlow', 'Frankie',
    'Blake', 'Dana', 'Noel', 'Jordan', 'Taylor', 'Harper'];
  // The people of the check-up, in people/new/. w or m and a number, a letter that people who look alike share, and the pictures there are:
  // y younger, m middle, o older. None of them is a villager. See tools/portraits.py.
  const STRANGERS = 'w01a:ymo w02a:ymo w03a:ym w04b:ymo w05b:ymo w06b:ymo w07b:ymo w08b:mo w09b:ym w10b:ymo w11b:ymo w12b:ymo w13c:ymo w14c:ymo w15c:ymo w16c:ymo w17d:ymo w18d:ymo w19d:ym w20d:ymo w21e:ymo w22e:ymo w23e:ymo m01a:ymo m02a:ymo m03a:ymo m04b:ymo m05b:ymo m06b:ym m07b:ymo m08c:ymo m09c:ymo m10c:ymo m11c:ymo m12d:ymo m13d:ymo m14d:ymo m15e:ymo m16e:ymo m17e:ymo m18e:ymo m19f:ymo m20f:ymo m21f:ymo m22f:ymo m23f:ymo'.split(' ');
  // The animals that pop up out of the lanterns. Their pictures are in film/.
  const ANIMALS = ['owl', 'frog', 'cat', 'rabbit', 'penguin', 'monkey', 'elephant', 'duck', 'lion'];

  // n = narrator
  const TALES = [
    { id: 's1', kind: 'story', title: 'The wrong sack', say: [['n', 'On Tuesday, Orla carried a blue sack up to the mill. She thought it was full of wheat. When the miller opened it, eleven sleepy hedgehogs rolled out onto the floor. Orla laughed so hard that she dropped her hat. The miller gave the hedgehogs a bowl of pears, and by evening they had all settled under the stairs.']],
      q: [['What color was the sack?', 'Blue', 'Red', 'Yellow'], ['Where did Orla carry it?', 'To the mill', 'To the inn', 'To the docks'], ['How many hedgehogs were inside?', 'Eleven', 'Seven', 'Fourteen'], ['What did the hedgehogs eat?', 'Pears', 'Bread', 'Carrots']] },
    { id: 'c1', kind: 'talk', title: 'Market plans', say: [['Tilda', 'Bram, are you going to the market tomorrow?'], ['Bram', 'No, I am going on Thursday. My cart has a broken wheel.'], ['Tilda', 'Could you bring me some candles when you go? I need six.'], ['Bram', 'Of course. Should I leave them at your house?'], ['Tilda', 'Leave them at the school, please. I am teaching until five.']],
      q: [['What day is Bram going to the market?', 'Thursday', 'Tuesday', 'Friday'], ['What is broken?', 'A cart wheel', 'A front door', 'A lantern'], ['How many candles does Tilda need?', 'Six', 'Four', 'Ten'], ['Where should Bram leave the candles?', 'At the school', 'At her house', 'At the inn']] },
    { id: 's2', kind: 'story', title: 'The borrowed boat', say: [['n', 'Magnus borrowed his sister\'s silver boat to visit the northern cloud. He packed a cheese sandwich, a lantern, and a map drawn by his grandfather. Halfway there, the wind stole the map. Magnus followed a flock of geese instead, and they led him to a warm green lake. He stayed for two nights, and came home with a jar of lake water for his sister.']],
      q: [['Whose boat did Magnus borrow?', 'His sister\'s', 'His neighbor\'s', 'His grandfather\'s'], ['What did the wind steal?', 'The map', 'The lantern', 'The sandwich'], ['What did Magnus follow?', 'A flock of geese', 'A winding river', 'A bright star'], ['How many nights did he stay?', 'Two', 'Four', 'One']] },
    { id: 'c2', kind: 'talk', title: 'A birthday surprise', say: [['Nell', 'Otis, it is Dora\'s birthday on the tenth. Let\'s surprise her.'], ['Otis', 'Good idea. I can make a walnut cake.'], ['Nell', 'She can\'t eat nuts. How about carrot cake?'], ['Otis', 'Carrot cake it is. Where should we hold the party?'], ['Nell', 'In the orchard, at three o\'clock. I will bring my fiddle.']],
      q: [['When is Dora\'s birthday?', 'The tenth', 'The twelfth', 'The second'], ['Which cake did they decide on?', 'Carrot', 'Walnut', 'Lemon'], ['Where will the party be?', 'In the orchard', 'In the barn', 'On the docks'], ['What will Nell bring?', 'Her fiddle', 'Some flowers', 'Paper lanterns']] },
    { id: 's3', kind: 'story', title: 'The clock tower guest', say: [['n', 'The town clock stopped at twenty past four, on the morning of the harvest fair. Greta climbed ninety steps to look inside. A small brown owl had built a nest between the wheels. Greta did not want to disturb it, so she asked the baker to ring a hand bell every hour. The owl\'s three eggs hatched a week later.']],
      q: [['When did the clock stop?', 'Twenty past four', 'Ten past six', 'Half past two'], ['What was living in the clock?', 'An owl', 'A squirrel', 'A pigeon'], ['Who rang the hand bell?', 'The baker', 'The teacher', 'The blacksmith'], ['How many eggs hatched?', 'Three', 'Five', 'Two']] },
    { id: 'c3', kind: 'talk', title: 'The lost key', say: [['Arlo', 'Maeve, have you seen my brass key? It opens the boathouse.'], ['Maeve', 'When did you last have it?'], ['Arlo', 'On Monday, when I was fishing with Emil.'], ['Maeve', 'Did you check your green coat? You wore it that day.'], ['Arlo', 'I did, but there is a hole in the pocket. The key must be in the lining!']],
      q: [['What does the key open?', 'The boathouse', 'The mill', 'A wooden chest'], ['Who was Arlo fishing with?', 'Emil', 'Bram', 'Hugo'], ['What color is Arlo\'s coat?', 'Green', 'Gray', 'Brown'], ['Where does Arlo think the key is?', 'In the coat lining', 'In the boat', 'In the river']] },
    { id: 's4', kind: 'story', title: 'The purple door', say: [['n', 'Hugo wanted to paint his front door green, like his neighbor\'s. The shop had only purple left, and it was half price. He painted the door on Saturday, and worried about it all night. On Sunday morning, a line of children stood outside. They thought it was a candy shop. Hugo now sells lemon drops from his kitchen window every weekend.']],
      q: [['What color did Hugo want at first?', 'Green', 'Blue', 'White'], ['What day did he paint the door?', 'Saturday', 'Sunday', 'Thursday'], ['What did the children think it was?', 'A candy shop', 'A school', 'A toy shop'], ['What does Hugo sell now?', 'Lemon drops', 'Mint sticks', 'Ginger cookies']] },
    { id: 'c4', kind: 'talk', title: 'The sore knee', say: [['Rufus', 'Good morning, Dora. My knee has been sore since I fell off the ladder.'], ['Dora', 'Which knee is it?'], ['Rufus', 'The left one. I was picking cherries.'], ['Dora', 'Rest it for four days, and put a cold cloth on it at night.'], ['Rufus', 'But the dance is on Friday!'], ['Dora', 'Then you can play the drum, sitting down.']],
      q: [['Which knee is sore?', 'The left', 'The right', 'Both of them'], ['What was Rufus picking?', 'Cherries', 'Apples', 'Pears'], ['How long should he rest?', 'Four days', 'Two days', 'One week'], ['What can he do at the dance?', 'Play the drum', 'Serve the food', 'Sing']] },
    { id: 's5', kind: 'story', title: 'The late letter', say: [['n', 'Pearl received a letter that had taken thirty years to arrive. It was from her old music teacher, who had moved to the southern islands. The letter asked her to come and play the cello at a wedding. Pearl wrote back anyway. A month later, a parcel came, with a photograph of the wedding and a ticket for the spring ferry.']],
      q: [['How long did the letter take?', 'Thirty years', 'Twelve years', 'Fifty years'], ['Who sent it?', 'Her music teacher', 'Her cousin', 'An old neighbor'], ['Which instrument does Pearl play?', 'The cello', 'The flute', 'The piano'], ['What was the ticket for?', 'The spring ferry', 'A concert', 'The winter train']] },
    { id: 'c5', kind: 'talk', title: 'New neighbors', say: [['Greta', 'Emil, did you meet the family in the yellow house?'], ['Emil', 'Yes. They moved here from the eastern cliffs. They have twin boys.'], ['Greta', 'What does the mother do?'], ['Emil', 'She repairs clocks. The father grows mushrooms in the cellar.'], ['Greta', 'I will take them some bread on Sunday.']],
      q: [['What color is their house?', 'Yellow', 'White', 'Red'], ['What children do they have?', 'Twin boys', 'Three girls', 'A baby'], ['What does the mother do?', 'Repairs clocks', 'Teaches music', 'Makes shoes'], ['What will Greta take them?', 'Bread', 'Soup', 'Flowers']] },
    { id: 's6', kind: 'story', title: 'Rain at the picnic', say: [['n', 'Ivy planned a picnic on the hill for nine friends. She baked two plum pies, and borrowed a striped blanket from the inn. At noon, the rain began. Everyone ran to the old barn, where a goat was already asleep on the hay. They ate the pies there, and sang until dark. The goat ate the corner of the blanket.']],
      q: [['How many friends did Ivy invite?', 'Nine', 'Six', 'Twelve'], ['What kind of pies did she bake?', 'Plum', 'Apple', 'Cherry'], ['Where did they hide from the rain?', 'In the barn', 'In the mill', 'In the chapel'], ['What did the goat eat?', 'Part of the blanket', 'The last pie', 'Ivy\'s hat']] },
    { id: 'c6', kind: 'talk', title: 'Catching the ferry', say: [['Hugo', 'Orla, what time does the ferry leave?'], ['Orla', 'At a quarter past seven, from dock two. It used to be dock five.'], ['Hugo', 'How much is a ticket?'], ['Orla', 'Eight coins, but it is half price if you bring your own chair.'], ['Hugo', 'I had better find my folding chair. I am visiting my aunt.']],
      q: [['When does the ferry leave?', 'A quarter past seven', 'Half past eight', 'A quarter to six'], ['Which dock does it leave from now?', 'Dock two', 'Dock five', 'Dock three'], ['How much is a full ticket?', 'Eight coins', 'Ten coins', 'Four coins'], ['Who is Hugo visiting?', 'His aunt', 'His brother', 'An old friend']] },
    { id: 's7', kind: 'story', title: 'The night watch', say: [['n', 'Silas kept watch at the sky dock on the coldest night of the year. At midnight he saw a red light, blinking in the clouds. It was a small airship with a broken rudder. Silas guided it in with his lantern. The captain had no money, so she gave him her wool gloves, and a recipe for onion soup.']],
      q: [['What color was the blinking light?', 'Red', 'Green', 'White'], ['What was broken on the airship?', 'The rudder', 'The sail', 'The engine'], ['How did Silas guide it in?', 'With his lantern', 'With a bell', 'With a whistle'], ['What was the recipe for?', 'Onion soup', 'Fish stew', 'Honey cake']] },
    { id: 'c7', kind: 'talk', title: 'The leaking roof', say: [['Pearl', 'Magnus, the library roof is leaking again, right above the poetry books.'], ['Magnus', 'I can fix it on Wednesday, if it is dry.'], ['Pearl', 'What do you need?'], ['Magnus', 'Twenty tiles, and someone to hold the ladder.'], ['Pearl', 'Silas can hold it. I will make you both some pea soup.']],
      q: [['What is under the leak?', 'The poetry books', 'The old maps', 'The front desk'], ['How many tiles does Magnus need?', 'Twenty', 'Twelve', 'Forty'], ['Who will hold the ladder?', 'Silas', 'Bram', 'Pearl'], ['What soup will Pearl make?', 'Pea', 'Tomato', 'Potato']] },
  ];

  // Key details to listen for when a player tells a story back: [what is shown, words that count].
  const FACTS = {
    s1: [['It was Tuesday', 'tuesday'], ['The sack was blue', 'blue'], ['She took it to the mill', 'mill'], ['She expected wheat', 'wheat|grain|flour'], ['There were eleven', 'eleven|11'], ['Hedgehogs were inside', 'hedge ?hog'], ['She dropped her hat', 'hat'], ['They ate pears', 'pear|pairs'], ['They slept under the stairs', 'stair']],
    c1: [['Bram is going on Thursday', 'thursday'], ['His cart has a broken wheel', 'wheel'], ['Tilda wants candles', 'candle'], ['She needs six', 'six|6'], ['Leave them at the school', 'school'], ['She teaches until five', 'five|5']],
    s2: [['It was his sister\'s boat', 'sister'], ['The boat was silver', 'silver'], ['He went to the northern cloud', 'north|cloud'], ['He packed a sandwich', 'sandwich|cheese'], ['His grandfather drew the map', 'grand ?(father|pa|dad)'], ['The wind stole the map', 'wind'], ['He followed geese', 'geese|goose'], ['He found a warm lake', 'lake'], ['He stayed two nights', 'two|2'], ['He brought back a jar', 'jar']],
    c2: [['It is Dora\'s birthday', 'birthday'], ['It is on the tenth', 'tenth|10th|ten|10'], ['It is a surprise', 'surpris'], ['Dora cannot eat nuts', 'nut'], ['They chose carrot cake', 'carrot'], ['The party is in the orchard', 'orchard'], ['It starts at three', 'three|3'], ['Nell will bring her fiddle', 'fiddle|violin']],
    s3: [['The town clock stopped', 'clock'], ['It was twenty past four', '(twenty|20) past (four|4)|4 20|four twenty'], ['It was the harvest fair', 'harvest|fair'], ['There were ninety steps', 'ninety|90'], ['An owl lived there', 'owl'], ['It had built a nest', 'nest'], ['The baker helped', 'baker'], ['A hand bell was rung', 'bell'], ['Three eggs hatched', 'three|3']],
    c3: [['Arlo lost his key', 'key'], ['It opens the boathouse', 'boat ?house'], ['He had it on Monday', 'monday'], ['He was fishing', 'fish'], ['Emil was with him', 'emil|emile|email'], ['He wore his green coat', 'green|coat'], ['The pocket has a hole', 'hole|pocket'], ['The key is in the lining', 'lining']],
    s4: [['He wanted a green door', 'green'], ['It was like his neighbor\'s', 'neighbou?r'], ['Only purple was left', 'purple'], ['It was half price', 'half'], ['He painted on Saturday', 'saturday'], ['He worried all night', 'worr'], ['Children lined up', 'child|kids'], ['They thought it was a candy shop', 'candy|sweet'], ['He sells lemon drops', 'lemon']],
    c4: [['Rufus has a sore knee', 'knee'], ['It is the left one', 'left'], ['He fell off a ladder', 'ladder'], ['He was picking cherries', 'cherr'], ['Rest for four days', 'four|4'], ['Use a cold cloth', 'cold|cloth'], ['The dance is on Friday', 'friday|dance'], ['He can play the drum', 'drum']],
    s5: [['Pearl got a letter', 'letter'], ['It took thirty years', 'thirty|30'], ['It was from her music teacher', 'teacher'], ['The teacher moved to the southern islands', 'south|island'], ['She plays the cello', 'cello'], ['It was for a wedding', 'wedding'], ['She wrote back', 'wrote|repl(y|ied)|answered'], ['A photograph came', 'photo|picture'], ['There was a ferry ticket', 'ferry|ticket']],
    c5: [['The house is yellow', 'yellow'], ['They came from the eastern cliffs', 'east|cliff'], ['They have twin boys', 'twin'], ['The mother repairs clocks', 'clock'], ['The father grows mushrooms', 'mushroom'], ['They grow in the cellar', 'cellar|basement'], ['Greta will take bread', 'bread'], ['She will go on Sunday', 'sunday']],
    s6: [['Ivy planned a picnic', 'picnic'], ['Nine friends came', 'nine|9'], ['She baked plum pies', 'plum'], ['She borrowed a striped blanket', 'blanket'], ['It rained at noon', 'rain|noon'], ['They ran to the barn', 'barn'], ['A goat was there', 'goat'], ['They sang until dark', 'sang|sing|song']],
    c6: [['It is about the ferry', 'ferry'], ['It leaves at a quarter past seven', 'quarter past (seven|7)|7 15|seven fifteen'], ['It leaves from dock two', 'dock (two|2|to|too)'], ['It used to be dock five', 'five|5'], ['A ticket is eight coins', 'eight|8'], ['It is half price with a chair', 'half'], ['Hugo needs his folding chair', 'chair'], ['He is visiting his aunt', 'aunt|ant']],
    s7: [['Silas kept watch', 'watch|guard'], ['It was the coldest night', 'cold'], ['It was midnight', 'midnight'], ['He saw a red light', 'red'], ['It was an airship', 'air ?ship|ship'], ['The rudder was broken', 'rudder'], ['He used his lantern', 'lantern'], ['He was given gloves', 'glove'], ['He got an onion soup recipe', 'onion|soup']],
    c7: [['The library roof leaks', 'roof'], ['It is above the poetry books', 'poetry|poem'], ['Magnus will fix it on Wednesday', 'wednesday'], ['Only if it is dry', 'dry'], ['He needs twenty tiles', 'twenty|20'], ['Someone must hold the ladder', 'ladder'], ['Silas will hold it', 'silas'], ['Pearl will make pea soup', 'soup|pea']],
  };

  // A reminder for each villager and each tale, used as a first hint. It never holds the name or the answer to a question.
  // For the ten words of each session: twelve groups of twelve everyday words, in the same order in both languages.
  const WORDS = [
    ['apple', 'grape', 'lemon', 'cherry', 'peach', 'melon', 'plum', 'fig', 'pear', 'banana', 'orange', 'mango'],
    ['hammer', 'saw', 'nail', 'ladder', 'drill', 'shovel', 'rake', 'pliers', 'wrench', 'bucket', 'chisel', 'screw'],
    ['shirt', 'scarf', 'glove', 'boot', 'coat', 'belt', 'sock', 'hat', 'dress', 'sweater', 'tie', 'sandal'],
    ['horse', 'goat', 'camel', 'fox', 'bear', 'sheep', 'wolf', 'donkey', 'tiger', 'mouse', 'deer', 'turtle'],
    ['chair', 'table', 'bed', 'shelf', 'sofa', 'desk', 'mirror', 'carpet', 'drawer', 'pillow', 'curtain', 'stool'],
    ['fork', 'spoon', 'kettle', 'plate', 'pot', 'cup', 'oven', 'knife', 'bowl', 'tray', 'jar', 'pan'],
    ['piano', 'guitar', 'drum', 'violin', 'flute', 'trumpet', 'harp', 'cello', 'organ', 'banjo', 'accordion', 'clarinet'],
    ['rain', 'snow', 'storm', 'cloud', 'wind', 'fog', 'frost', 'rainbow', 'thunder', 'hail', 'lightning', 'breeze'],
    ['nose', 'knee', 'elbow', 'ear', 'thumb', 'chin', 'shoulder', 'heel', 'neck', 'wrist', 'tooth', 'eyebrow'],
    ['train', 'bus', 'bicycle', 'truck', 'taxi', 'tractor', 'ferry', 'plane', 'tram', 'canoe', 'motorcycle', 'van'],
    ['rose', 'tulip', 'daisy', 'grass', 'fern', 'cactus', 'lily', 'sunflower', 'moss', 'clover', 'orchid', 'poppy'],
    ['bank', 'museum', 'hospital', 'library', 'bakery', 'station', 'theater', 'garage', 'hotel', 'pharmacy', 'stadium', 'castle'],
  ];
  const CLUES = {
    Orla: 'She opened a sack of wheat, and it was not wheat.', Bram: 'He takes his cart to the market.', Tilda: 'She teaches the children.', Otis: 'He loves to bake cakes.',
    Maeve: 'She helps people find what they have lost.', Hugo: 'He painted his front door a color he did not plan.', Pearl: 'She looks after the library.', Silas: 'He keeps watch at night.',
    Ivy: 'She invites everyone to her picnics.', Rufus: 'He fell off a ladder, and still wanted to dance.', Nell: 'She plans surprises for her friends.', Arlo: 'He goes fishing, and loses his keys.',
    Greta: 'She climbed up to look inside the town clock.', Emil: 'He is the first to know about new neighbors.', Dora: 'She knows what to do when something hurts.', Magnus: 'He set out on a long trip by boat.',
    s1: 'Orla thought it was wheat, and laughed until her hat fell off.', c1: 'Tilda asked Bram to bring her something.', s2: 'Magnus set out on a trip alone, and lost his way.', c2: 'Nell and Otis planned a party for Dora.',
    s3: 'The town clock stopped on the morning of the harvest fair, and Greta went up to look.', c3: 'Arlo had lost something, and Maeve helped him think.', s4: 'Hugo painted his front door, and worried about it all night.', c4: 'Rufus fell off a ladder, and Dora told him what to do.',
    s5: 'Pearl got a very old letter that asked her to play at a wedding.', c5: 'Greta and Emil talked about a family that had just moved in.', s6: 'Ivy had a picnic on the hill, and then it started to rain.', c6: 'Hugo asked Orla about a trip he wanted to make.',
    s7: 'On a very cold night, Silas saw something in the clouds.', c7: 'Pearl asked Magnus to repair something at the library.',
  };

  // Quick yes-or-no words that keep the mind busy while a list is being held.
  const LIVING = ['Oak tree', 'Rabbit', 'Tulip', 'Salmon', 'Beetle', 'Horse', 'Fern', 'Sparrow', 'Mushroom', 'Goat', 'Clover', 'Whale', 'Bee', 'Rose', 'Otter', 'Moss'];
  const NOT_LIVING = ['Spoon', 'Ladder', 'Window', 'Hammer', 'Teapot', 'Bicycle', 'Button', 'Bridge', 'Pillow', 'Anchor', 'Mirror', 'Candle', 'Coin', 'Carpet', 'Bucket', 'Violin'];

  const Content = { VILLAGERS, CHECK_NAMES, STRANGERS, ANIMALS, TALES, FACTS, CLUES, WORDS, LIVING, NOT_LIVING };
  root.Content = Content;
  if (typeof module !== 'undefined' && module.exports) module.exports = Content;
})(typeof window !== 'undefined' ? window : globalThis);
