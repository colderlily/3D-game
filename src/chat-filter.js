const blockedWords = [
  'arse',
  'ass',
  'asshole',
  'bastard',
  'bitch',
  'bollocks',
  'bullshit',
  'crap',
  'cunt',
  'damn',
  'dick',
  'dumbass',
  'fuck',
  'fucker',
  'fucking',
  'motherfucker',
  'piss',
  'prick',
  'shit',
  'shitty',
  'twat',
  'wanker',
];

const substitutions = new Map([
  ['0', 'o'],
  ['1', 'i'],
  ['3', 'e'],
  ['4', 'a'],
  ['5', 's'],
  ['7', 't'],
  ['8', 'b'],
  ['@', 'a'],
  ['$','s'],
]);

const blockedPatterns = blockedWords.map((word) => {
  const letters = [...word].join('[^a-z0-9]*');
  return new RegExp(`(?:^|[^a-z0-9])${letters}(?=$|[^a-z0-9])`);
});

export function containsProfanity(message) {
  const normalized = message
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[0134578@$]/g, (character) => substitutions.get(character));
  return blockedPatterns.some((pattern) => pattern.test(normalized));
}
