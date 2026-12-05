// rhymes.js — the word data for Rhyme Riot.
//
// Every family is a set of ordinary English words that rhyme with each other
// (same stressed vowel and ending sound). A target word is drawn from a family;
// any *other* word from the same family counts as a rhyme of it.
//
// Curated by hand for this game: common words only, no proper names, no
// obscure words. Each family has 6 to 10 members so there is always a rhyme
// to find, but never so many that the choice is trivial.

/** Rhyme families: each inner array is one family of rhyming words. */
export const RHYME_FAMILIES = [
  ['cat', 'hat', 'bat', 'mat', 'flat', 'chat', 'sat', 'rat', 'pat', 'brat'],
  ['light', 'night', 'right', 'fight', 'sight', 'tight', 'bright', 'flight'],
  ['day', 'play', 'say', 'way', 'may', 'stay', 'gray', 'pray'],
  ['bee', 'see', 'tree', 'free', 'three', 'knee', 'key', 'pea'],
  ['moon', 'soon', 'noon', 'spoon', 'zoo', 'blue', 'glue', 'true'],
  ['win', 'pin', 'spin', 'thin', 'chin', 'grin', 'twin', 'sin'],
  ['hop', 'top', 'pop', 'stop', 'shop', 'drop', 'cop', 'mop'],
  ['ball', 'fall', 'call', 'tall', 'wall', 'small', 'hall', 'mall'],
  ['king', 'ring', 'sing', 'wing', 'thing', 'spring', 'bring', 'sting'],
  ['rock', 'sock', 'lock', 'block', 'clock', 'knock', 'shock'],
  ['bell', 'sell', 'tell', 'well', 'fell', 'smell', 'shell'],
  ['back', 'pack', 'sack', 'track', 'black', 'snack', 'crack'],
  ['bug', 'hug', 'rug', 'mug', 'plug', 'tug', 'dug'],
  ['best', 'nest', 'west', 'test', 'rest', 'guest', 'chest'],
  ['hand', 'sand', 'land', 'band', 'grand', 'stand', 'bland'],
  ['deep', 'sleep', 'keep', 'sheep', 'sweep', 'peep', 'creep'],
  ['more', 'store', 'core', 'shore', 'door', 'floor', 'wore'],
  ['rain', 'train', 'main', 'pain', 'gain', 'chain', 'plain', 'brain'],
  ['out', 'shout', 'about', 'doubt', 'trout', 'sprout'],
  ['jump', 'bump', 'pump', 'lump', 'dump', 'stump', 'clump'],
  ['cash', 'dash', 'flash', 'splash', 'crash', 'mash', 'stash'],
  ['hill', 'bill', 'fill', 'will', 'still', 'spill', 'chill', 'grill'],
  ['dog', 'fog', 'log', 'jog', 'hog', 'frog', 'bog'],
  ['bed', 'red', 'fed', 'led', 'shed', 'sled', 'dead'],
  ['wet', 'pet', 'net', 'set', 'get', 'jet', 'met'],
  ['lip', 'sip', 'hip', 'tip', 'ship', 'trip', 'grip'],
  ['sit', 'hit', 'bit', 'kit', 'fit', 'pit', 'split'],
  ['hot', 'pot', 'lot', 'dot', 'spot', 'rot', 'shot'],
  ['sun', 'fun', 'run', 'bun', 'gun', 'spun', 'stun'],
  ['car', 'star', 'far', 'bar', 'jar', 'scar', 'char'],
  ['born', 'corn', 'horn', 'torn', 'worn', 'thorn'],
  ['art', 'part', 'start', 'smart', 'cart', 'dart', 'chart'],
  ['air', 'hair', 'fair', 'pair', 'stair', 'chair', 'flair'],
  ['ear', 'fear', 'near', 'dear', 'clear', 'gear', 'sheer'],
  ['old', 'cold', 'gold', 'bold', 'hold', 'sold', 'fold'],
  ['time', 'lime', 'dime', 'chime', 'prime', 'crime'],
  ['bone', 'stone', 'phone', 'home', 'lone', 'clone'],
  ['eat', 'heat', 'seat', 'meat', 'beat', 'neat', 'wheat'],
  ['cow', 'now', 'how', 'wow', 'brow', 'plow', 'chow'],
  ['kick', 'sick', 'pick', 'thick', 'stick', 'trick', 'brick', 'click'],
  ['sunk', 'bunk', 'trunk', 'drunk', 'chunk', 'hunk'],
  ['kiss', 'miss', 'hiss', 'bliss', 'this', 'swiss'],
];

/** word -> family index, built once so lookups are cheap. */
const WORD_TO_FAMILY = new Map();
for (let i = 0; i < RHYME_FAMILIES.length; i++) {
  for (const word of RHYME_FAMILIES[i]) WORD_TO_FAMILY.set(word, i);
}

/** Normalise raw player input: lower case, letters only. */
export function cleanWord(raw) {
  return String(raw ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
}

/** True when the word is in the dictionary at all. */
export function isKnownWord(word) {
  return WORD_TO_FAMILY.has(cleanWord(word));
}

/** True when `a` is a rhyme of `b`: same family, but not the same word. */
export function rhymesWith(a, b) {
  const x = cleanWord(a);
  const y = cleanWord(b);
  if (x === '' || y === '' || x === y) return false;
  const fx = WORD_TO_FAMILY.get(x);
  return fx !== undefined && fx === WORD_TO_FAMILY.get(y);
}

/** Every word that rhymes with `word` (its family-mates, never itself). */
export function rhymesOf(word) {
  const family = WORD_TO_FAMILY.get(cleanWord(word));
  if (family === undefined) return [];
  return RHYME_FAMILIES[family].filter((w) => w !== cleanWord(word));
}

/** One example rhyme of `word`, or '' when the word has no family. */
export function exampleRhyme(word) {
  const mates = rhymesOf(word);
  return mates.length > 0 ? mates[0] : '';
}

/** All words in the dictionary, for picking targets. */
export function allWords() {
  return [...WORD_TO_FAMILY.keys()];
}

/** A random family index, optionally avoiding the given family indices. */
export function randomFamilyIndex(random, avoid = []) {
  const avoidSet = new Set(avoid);
  const open = [];
  for (let i = 0; i < RHYME_FAMILIES.length; i++) {
    if (!avoidSet.has(i)) open.push(i);
  }
  const pool = open.length > 0 ? open : RHYME_FAMILIES.map((_, i) => i);
  return pool[Math.floor(random() * pool.length)];
}

/** A random word from a family. */
export function randomWordFromFamily(familyIndex, random) {
  const family = RHYME_FAMILIES[familyIndex];
  return family[Math.floor(random() * family.length)];
}
