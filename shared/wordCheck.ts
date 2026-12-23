// The word check: looks through a song's words for content worth attention.
//
// It is a plain list of words and phrases, matched as whole words. It can miss
// things, and it can flag a word used in a good sense ("thou shalt not kill").
// So it reports what it found and where, and leaves the judging to the reader.

export type WordCategory =
  | "profanity"
  | "takingTheNameInVain"
  | "sexual"
  | "drugsAndDrink"
  | "violence"
  | "occult";

export const CATEGORY_LABELS: Record<WordCategory, string> = {
  profanity: "Cursing",
  takingTheNameInVain: "The Lord's name in vain",
  sexual: "Sexual content",
  drugsAndDrink: "Drugs and drunkenness",
  violence: "Violence",
  occult: "Occult and idols",
};

// Each entry is matched as a whole word or phrase, without regard to capitals.
// A trailing * matches any ending ("curs*" matches curse, cursed, cursing).
// Words that hymns and the Holy Bible itself use often (blood, the devil, Satan,
// damned, naked, the great whore, high, die) are left out on purpose, so a
// Scripture song is not flagged for quoting Scripture.
const LISTS: Record<WordCategory, string[]> = {
  profanity: [
    "fuck*", "motherfuck*", "shit*", "bullshit", "bitch*", "bastard*", "asshole*",
    "damn", "dammit", "piss*", "cunt*", "dick", "dicks", "pussy", "pussies",
    "nigga*", "hoe", "hoes", "slut*", "crap", "wtf",
  ],
  takingTheNameInVain: [
    "goddamn*", "god damn*", "oh my god", "omg", "jesus christ", "for god's sake",
    "for christ's sake", "swear to god",
  ],
  sexual: [
    "sex", "sexy", "nude", "stripper*", "twerk*", "booty", "thong", "orgasm*",
    "seduce*", "seduction", "lust", "lusting", "horny", "make love", "between the sheets",
  ],
  drugsAndDrink: [
    "weed", "blunt", "blunts", "kush", "marijuana", "cocaine", "heroin", "molly",
    "ecstasy", "codeine", "xanax", "percocet*", "percs", "pills",
    "stoned", "drunk*", "liquor", "tequila", "vodka", "whiskey", "henny",
    "hennessy", "wasted", "smoke weed", "rolling up",
  ],
  violence: [
    "kill*", "murder*", "shoot him", "shoot you", "gun", "guns", "glock*", "pistol*",
    "rifle*", "body bag*", "stab*", "bullet*", "choppa*", "opps", "smoke you",
  ],
  occult: [
    "witch", "witches", "witchcraft", "sorcer*", "voodoo", "vodou", "hex", "hexes",
    "tarot", "zodiac", "horoscope*", "lucifer",
    "illuminati", "baphomet", "666", "pentagram*", "goddess", "ritual*", "seance",
    "ouija", "necromanc*",
  ],
};

export type WordFlag = {
  category: WordCategory;
  label: string;
  word: string; // the word as heard in the song
  lineIndex: number;
};

export type WordLine = { start: number | null; end: number | null; text: string };

export type WordCheckResult = {
  flags: WordFlag[];
  counts: Partial<Record<WordCategory, number>>;
  total: number;
};

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Builds one pattern per entry: whole word, apostrophes allowed, * = any ending.
const PATTERNS: { category: WordCategory; length: number; re: RegExp }[] = (
  Object.keys(LISTS) as WordCategory[]
).flatMap((category) =>
  LISTS[category].map((entry) => {
    const stem = entry.endsWith("*") ? entry.slice(0, -1) : entry;
    const body = escape(stem).replace(/ /g, "\\s+").replace(/'/g, "['’]");
    const tail = entry.endsWith("*") ? "[a-z'’]*" : "";
    return {
      category,
      length: stem.length,
      re: new RegExp(`(?<![a-z0-9'’])${body}${tail}(?![a-z0-9])`, "gi"),
    };
  }),
)
  // Longer phrases first, so "smoke weed" is one flag, not two.
  .sort((x, y) => y.length - x.length);

export function checkWords(lines: WordLine[]): WordCheckResult {
  const flags: WordFlag[] = [];
  const counts: Partial<Record<WordCategory, number>> = {};
  lines.forEach((line, lineIndex) => {
    // One flag per stretch of words, even if two list entries match it.
    const taken: [number, number][] = [];
    for (const { category, re } of PATTERNS) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(line.text))) {
        const from = m.index;
        const to = from + m[0].length;
        if (taken.some(([a, b]) => from < b && to > a)) continue;
        taken.push([from, to]);
        flags.push({ category, label: CATEGORY_LABELS[category], word: m[0], lineIndex });
        counts[category] = (counts[category] || 0) + 1;
      }
    }
  });
  return { flags, counts, total: flags.length };
}
