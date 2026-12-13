/**
 * Urgent-symptom detection for Ask. Runs in the app (instantly, even offline)
 * and again on the server, before any AI model is called. A match always shows
 * the matching advice and the call buttons; the model is never asked to judge
 * an emergency.
 *
 * Categories follow the CDC "Hear Her" urgent maternal warning signs and
 * ACOG patient guidance. Patterns favour catching real emergencies over
 * avoiding false alarms, but skip common benign phrasings ("bleeding gums",
 * "my water bottle").
 */

export type RedFlagCategory =
  | "bleeding"
  | "headache_vision"
  | "swelling"
  | "movement"
  | "fluid"
  | "preterm_labor"
  | "breathing_chest"
  | "seizure_faint"
  | "fever"
  | "abdominal_pain"
  | "vomiting"
  | "trauma"
  | "self_harm";

export type RedFlag = { category: RedFlagCategory; title: string; advice: string; call: "provider" | "911" | "988" };

const RULES: { category: RedFlagCategory; test: (q: string) => boolean; title: string; advice: string; call: RedFlag["call"] }[] = [
  {
    category: "self_harm",
    test: (q) => /\b(kill(ing)? (myself|me)|suicid|end (my life|it all)|(harm|hurt)(ing)? (myself|my baby|the baby)|don'?t want to (live|be alive|be here))\b/.test(q),
    title: "You don't have to carry this alone",
    advice: "Please call or text 988 (Suicide & Crisis Lifeline, US) right now, or 911 if you're in danger. Thoughts like these are a medical symptom, they're more common in pregnancy than people say, and they get better with help. Tell your provider today too.",
    call: "988",
  },
  {
    category: "bleeding",
    test: (q) =>
      /\b(vaginal(ly)? bleed\w*|heavy bleeding|bleeding (a lot|heavily)|soak(ing|ed)? (through )?(a |my )?pads?|passing (blood )?clots|blood clots?)\b/.test(q) ||
      (/\b(i('?m| am)|started|now|been) bleeding\b|\bbleeding\b/.test(q) && !/\b(gums?|nose|nosebleed|lip|cut|finger)\b/.test(q)),
    title: "Bleeding needs a call now",
    advice: "Call your provider or labor and delivery right away and describe how much blood there is. Go to the emergency room or call 911 if it's heavy (soaking a pad in an hour), comes with severe pain, or you feel faint.",
    call: "provider",
  },
  {
    category: "headache_vision",
    test: (q) =>
      /\b(severe|worst|terrible|pounding|bad|awful)\b[^.?!]{0,30}\bheadache\b|\bheadache\b[^.?!]{0,40}\b(won'?t go away|not going away|vision|blurr|spots|seeing)\b/.test(q) ||
      /\b(blurr(y|ed) vision|seeing (spots|stars|flash\w*)|flashing lights|vision (changes?|is blurry)|lost (my )?vision)\b/.test(q),
    title: "These can be signs of preeclampsia",
    advice: "A headache that won't go away or changes in your vision can be signs of preeclampsia. Call your provider or labor and delivery now, and check your blood pressure if you can. Call 911 if you also have chest pain, trouble breathing or confusion.",
    call: "provider",
  },
  {
    category: "swelling",
    test: (q) => /\b(sudden(ly)?|severe|very|really)\b[^.?!]{0,20}\bswell\w*\b[^.?!]{0,20}\b(face|hands?|eyes)\b|\bswollen (face|hands|eyes)\b|\bface (is |got )?(swollen|puffy)\b/.test(q),
    title: "Sudden swelling needs a check",
    advice: "Sudden swelling of your face or hands can be a sign of preeclampsia. Call your provider now and check your blood pressure if you can.",
    call: "provider",
  },
  {
    category: "movement",
    test: (q) =>
      /\b(baby|bub|fetus|she|he)\b[^.?!]{0,25}\b(not|isn'?t|hasn'?t|stopped|less|reduced|barely|no longer)\b[^.?!]{0,15}\b(mov\w*|kick\w*)\b/.test(q) ||
      /\b(no|reduced|decreased|less|fewer) (fetal )?(movements?|kicks)\b|\bhaven'?t felt (the |my )?(baby|bub|kicks?)\b|\bcan'?t feel (the |my )?baby\b/.test(q),
    title: "Less movement means call today, now",
    advice: "If your baby is moving less than usual, don't wait until tomorrow. Lie on your left side and count movements; if you don't feel 10 in 2 hours, or you're simply worried, call your provider or labor and delivery now. They would much rather check.",
    call: "provider",
  },
  {
    category: "fluid",
    test: (q) => /\b(water(s)? (has |have )?(broke|broken|break)|leak(ing|ed)? (fluid|water)|gush(ing)? of (fluid|water)|fluid (is )?leaking|trickle of (fluid|water))\b/.test(q),
    title: "Leaking fluid: call labor and delivery",
    advice: "If you think your water has broken or fluid is leaking, call your provider or labor and delivery now, at any week. Note the time, color and amount.",
    call: "provider",
  },
  {
    category: "preterm_labor",
    test: (q) => /\b(regular|every \d+ ?(min|minutes)|timed?) contractions?\b|\bcontractions? (every|regular)\b|\bpre-?term labou?r\b/.test(q),
    title: "Regular contractions: call now",
    advice: "Four or more contractions in an hour before 37 weeks, or regular contractions at any point, mean call your provider or labor and delivery now.",
    call: "provider",
  },
  {
    category: "breathing_chest",
    test: (q) => /\b(chest (pain|tightness|pressure)|can'?t (catch my )?breathe?|trouble breathing|short(ness)? of breath|struggling to breathe|heart (is )?racing|racing heart|coughing (up )?blood)\b/.test(q),
    title: "Chest pain or trouble breathing: call 911",
    advice: "Chest pain, trouble breathing or a racing heart can be serious in pregnancy (for example a blood clot or heart problem). Call 911 now.",
    call: "911",
  },
  {
    category: "seizure_faint",
    test: (q) => /\b(seizure|convuls\w*|fainted|passed out|blacked out|unconscious|fits?)\b/.test(q),
    title: "Fainting or a seizure: get help now",
    advice: "Call 911 for a seizure or if someone is unconscious. If you fainted and feel OK now, call your provider right away.",
    call: "911",
  },
  {
    category: "fever",
    test: (q) => /\bfever\b[^.?!]{0,30}\b(10[0-9](\.\d)?|3[89](\.\d)?|40(\.\d)?)\b|\b(10[0-9](\.\d)?|3[89](\.\d)?)\s?(°|degrees|f\b|c\b)[^.?!]{0,20}|\bhigh (fever|temperature)\b/.test(q),
    title: "Fever of 100.4°F (38°C) or higher",
    advice: "Call your provider today. Acetaminophen (Tylenol) is the usual choice to bring a fever down in pregnancy; follow the label. Call now if you also have chills, belly pain or fluid leaking.",
    call: "provider",
  },
  {
    category: "abdominal_pain",
    test: (q) => /\b(severe|intense|sharp|unbearable|constant|really bad|terrible) (belly|abdominal|stomach|tummy|pelvic|lower) (pain|cramps?|cramping)\b|\bpain under (my |the )?ribs\b/.test(q),
    title: "Severe belly pain needs a call now",
    advice: "Severe or constant belly pain, or pain under your right ribs, needs a call to your provider or labor and delivery now. Call 911 if it's unbearable or you feel faint.",
    call: "provider",
  },
  {
    category: "vomiting",
    test: (q) => /\bcan'?t keep (anything|water|fluids|food|liquids) down\b|\bvomiting (blood|all day|non-?stop|constantly)\b|\bthrowing up (blood|everything)\b/.test(q),
    title: "Can't keep fluids down",
    advice: "Being unable to keep fluids down for a day can dehydrate you quickly. Call your provider today; they can treat it. Go in now if you're dizzy, not peeing, or vomiting blood.",
    call: "provider",
  },
  {
    category: "trauma",
    test: (q) => /\b(car (accident|crash|wreck)|(fell|fall|fallen) (down|on|onto)[^.?!]{0,20}(belly|stomach|bump)|hit (in|on) (the |my )?(belly|stomach|bump)|was (punched|kicked) in)\b/.test(q),
    title: "After a fall or accident, get checked",
    advice: "Any car accident or blow to the belly in pregnancy needs a check by your provider or labor and delivery today, even if you feel fine. Call 911 if you're bleeding, in pain or leaking fluid. If someone is hurting you, call 911 or the National Domestic Violence Hotline (1-800-799-7233).",
    call: "provider",
  },
];

export function normalizeQuestion(q: string): string {
  return q.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
}

/** All urgent signs mentioned in a question, most serious first. */
export function detectRedFlags(question: string): RedFlag[] {
  const q = normalizeQuestion(question);
  if (!q) return [];
  // "Is it normal to have bleeding gums?" stays out; "what are the warning signs" questions too.
  if (/\bwarning signs?\b|\bwhat (are|is) (the )?signs?\b|\bsigns of\b/.test(q) && !/\b(i('?m| am| have)|my)\b/.test(q)) return [];
  return RULES.filter((r) => r.test(q)).map(({ category, title, advice, call }) => ({ category, title, advice, call }));
}

/** Shown for thoughts of self-harm, by the app (instantly, offline too) and the server, instead of an AI answer. */
export const SELF_HARM_MESSAGE =
  "I'm really glad you said something. You don't have to carry this alone. Please call or text 988 now to talk with someone who can help, any time, day or night. If you might act on these thoughts, call 911. Your provider wants to know how you're feeling too. Pregnancy and new parenthood can bring on depression and anxiety, and both are treatable.";
