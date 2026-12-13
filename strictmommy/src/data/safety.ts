/**
 * "Can I?" safety lookup.
 *
 * Each entry gives a verdict, the reason, and how to do it safely. Guidance
 * follows ACOG, CDC, FDA (food safety and the FDA/EPA fish advice), the NIH
 * and MotherToBaby (OTIS) fact sheets, as of late 2026. Medicines are general
 * over-the-counter guidance only: a provider who knows your history always
 * overrides this list, and prescriptions should never be stopped without
 * talking to them.
 */

import type { SourceId } from "./sources";

export type Verdict = "safe" | "limit" | "avoid" | "ask";

export type SafetyCategory = "Food" | "Drinks" | "Medicine" | "Vaccines" | "Beauty & skincare" | "Activities" | "Home & environment";

export type SafetyItem = {
  id: string;
  name: string;
  /** Extra words people search with. */
  aliases?: string[];
  category: SafetyCategory;
  verdict: Verdict;
  /** One line, shown in lists. */
  summary: string;
  /** Why: the risk or the reason it's fine. */
  why: string;
  /** How to do it safely, or what to use instead. */
  howTo?: string[];
  /** Weeks or trimesters where the verdict changes. */
  timing?: string;
};

export const VERDICT_META: Record<Verdict, { label: string; short: string }> = {
  safe: { label: "Generally safe", short: "Safe" },
  limit: { label: "OK with limits", short: "Limit" },
  avoid: { label: "Avoid", short: "Avoid" },
  ask: { label: "Ask your provider", short: "Ask" },
};

export const SAFETY: SafetyItem[] = [
  // ---------------------------------------------------------------- Food
  { id: "raw-sushi", name: "Raw sushi & sashimi", aliases: ["poke", "crudo", "raw fish", "tartare"], category: "Food", verdict: "avoid", summary: "Raw fish can carry listeria and parasites.", why: "Pregnancy weakens your defences against listeria, which can cross the placenta and cause miscarriage or stillbirth. Freezing kills parasites but not listeria.", howTo: ["Cooked rolls (eel, shrimp tempura, California with cooked crab) and veggie rolls are fine.", "Order cooked fish dishes at sushi restaurants."] },
  { id: "cooked-sushi", name: "Cooked sushi rolls", aliases: ["california roll", "eel", "unagi", "tempura roll"], category: "Food", verdict: "safe", summary: "Fully cooked fillings are fine.", why: "Cooking kills listeria and parasites. Choose low-mercury fish.", howTo: ["Avoid rolls made with king mackerel or bigeye tuna."] },
  { id: "deli-meat", name: "Deli meat & hot dogs", aliases: ["cold cuts", "lunch meat", "ham", "turkey slices", "bologna", "sandwich meat"], category: "Food", verdict: "limit", summary: "Only if heated until steaming hot.", why: "Ready-to-eat meats are a leading source of listeria, which keeps growing in the fridge.", howTo: ["Heat to 165°F (74°C) or until steaming: in a toasted panini, microwaved, or cooked in a dish.", "Shelf-stable canned meats are fine."] },
  { id: "cured-meat", name: "Salami, prosciutto & chorizo", aliases: ["pepperoni", "charcuterie", "cured meat", "jamon", "pancetta"], category: "Food", verdict: "limit", summary: "Cook them first; not cold off the board.", why: "Dry-cured meats are not cooked, so they can carry listeria and toxoplasma.", howTo: ["Pepperoni baked on a pizza until sizzling is fine.", "Crisp prosciutto or pancetta in a hot pan."] },
  { id: "pate", name: "Refrigerated pâté & meat spreads", aliases: ["pate", "terrine", "liver pate"], category: "Food", verdict: "avoid", summary: "Refrigerated pâté is a listeria risk.", why: "Refrigerated pâtés are a known listeria source. Liver pâté is also very high in vitamin A.", howTo: ["Canned, shelf-stable pâté is OK occasionally."] },
  { id: "undercooked-meat", name: "Rare or undercooked meat", aliases: ["rare steak", "medium rare", "pink burger", "steak tartare", "carpaccio"], category: "Food", verdict: "avoid", summary: "Cook to a safe internal temperature.", why: "Undercooked meat can carry toxoplasma, E. coli and salmonella. Toxoplasmosis can harm the baby's brain and eyes.", howTo: ["Whole beef, pork or lamb: 145°F (63°C), then rest 3 minutes.", "Ground meat: 160°F (71°C). Poultry: 165°F (74°C).", "Use a meat thermometer; colour isn't reliable."] },
  { id: "liver", name: "Liver", aliases: ["chicken liver", "beef liver", "foie gras"], category: "Food", verdict: "limit", summary: "Very high in preformed vitamin A.", why: "Too much preformed vitamin A (retinol) is linked to birth defects. A 3 oz serving of beef liver has roughly twice the 3,000 mcg daily upper limit.", howTo: ["Small portions no more than once a month, if at all.", "Skip liver supplements and cod liver oil."] },
  { id: "raw-eggs", name: "Raw or runny eggs", aliases: ["eggs", "egg", "soft boiled", "sunny side up", "over easy", "homemade mayo", "aioli", "tiramisu", "eggnog", "cookie dough", "hollandaise", "caesar dressing"], category: "Food", verdict: "limit", summary: "Fine if pasteurized; otherwise cook firm.", why: "Raw eggs can carry salmonella. It rarely reaches the baby but can make you very sick and dehydrated.", howTo: ["Pasteurized in-shell eggs can be eaten runny.", "Store-bought mayo, Caesar dressing and eggnog use pasteurized eggs and are fine.", "Homemade versions: use pasteurized eggs."] },
  { id: "cookie-dough", name: "Raw cookie dough & batter", aliases: ["cake batter", "raw flour"], category: "Food", verdict: "avoid", summary: "Raw flour and raw egg both carry risk.", why: "Raw flour has caused E. coli outbreaks, and raw eggs can carry salmonella.", howTo: ["Edible cookie dough made with heat-treated flour and no egg is fine."] },
  { id: "soft-cheese", name: "Soft cheese (brie, feta, goat)", aliases: ["brie", "camembert", "feta", "goat cheese", "blue cheese", "gorgonzola", "ricotta", "mozzarella", "burrata", "chevre"], category: "Food", verdict: "limit", summary: "Pasteurized only. Hot and bubbling is safest.", why: "Unpasteurized soft cheese is a top listeria source. Pasteurized is much safer, though soft, moist cheese can still be contaminated after pasteurizing.", howTo: ["Check the label says 'made with pasteurized milk'.", "Baked brie, cheese on pizza, or anything cooked until bubbling is safest.", "Hard cheeses are the low-risk choice."] },
  { id: "queso-fresco", name: "Queso fresco & Latin-style soft cheese", aliases: ["queso blanco", "panela", "cotija", "requeson", "queso"], category: "Food", verdict: "limit", summary: "Linked to listeria outbreaks even when labelled pasteurized.", why: "Fresh Hispanic-style cheeses have been linked to several listeria outbreaks, some from contamination after pasteurization.", howTo: ["Eat only when cooked until hot and bubbling.", "Avoid any made with raw milk, including from street vendors."] },
  { id: "hard-cheese", name: "Hard cheese (cheddar, parmesan)", aliases: ["cheddar", "parmesan", "gouda", "swiss", "manchego", "gruyere", "aged cheese"], category: "Food", verdict: "safe", summary: "A great calcium source.", why: "Hard, aged cheeses are too dry for listeria to grow easily." },
  { id: "raw-milk", name: "Raw (unpasteurized) milk", aliases: ["unpasteurized milk", "farm milk", "raw milk cheese"], category: "Food", verdict: "avoid", summary: "Can carry listeria, E. coli and more.", why: "Pasteurization is what kills the dangerous bacteria. Raw-milk products cause most dairy-linked listeria cases.", howTo: ["Choose milk and cheese labelled pasteurized."] },
  { id: "high-mercury-fish", name: "High-mercury fish", aliases: ["swordfish", "shark", "king mackerel", "tilefish", "bigeye tuna", "marlin", "orange roughy", "ahi"], category: "Food", verdict: "avoid", summary: "Swordfish, shark, king mackerel, tilefish, bigeye tuna, marlin, orange roughy.", why: "Mercury damages the baby's developing brain and nervous system and builds up in big predatory fish. These are on the FDA/EPA 'choices to avoid' list." },
  { id: "low-mercury-fish", name: "Salmon, sardines, shrimp & cod", aliases: ["salmon", "sardines", "shrimp", "cod", "tilapia", "trout", "anchovies", "pollock", "catfish", "crab", "scallops", "herring", "fish"], category: "Food", verdict: "safe", summary: "Aim for 2–3 servings (8–12 oz) a week.", why: "These are FDA/EPA 'best choices': low in mercury and rich in DHA, protein, iodine and vitamin D for the baby's brain and eyes.", howTo: ["Cook fish to 145°F (63°C), until it flakes."] },
  { id: "tuna", name: "Tuna (canned & steaks)", aliases: ["canned tuna", "albacore", "yellowfin", "tuna salad", "tuna steak"], category: "Food", verdict: "limit", summary: "Canned light: 2–3 a week. Albacore or yellowfin: 1 a week.", why: "Canned light tuna is a 'best choice'. Albacore (white) and yellowfin carry about three times as much mercury, so they're one serving a week. Bigeye is 'avoid'.", howTo: ["One serving is 4 oz (about the size of your palm)."] },
  { id: "smoked-salmon", name: "Smoked salmon & lox", aliases: ["lox", "nova", "gravlax", "smoked fish", "kippers"], category: "Food", verdict: "limit", summary: "Only if cooked or shelf-stable.", why: "Refrigerated smoked seafood can carry listeria.", howTo: ["Fine cooked into a hot dish such as a quiche or pasta.", "Canned or shelf-stable smoked fish is OK."] },
  { id: "raw-shellfish", name: "Raw oysters, clams & ceviche", aliases: ["oysters", "clams", "mussels", "ceviche", "raw shellfish"], category: "Food", verdict: "avoid", summary: "Raw shellfish carries vibrio, norovirus and more.", why: "Lime juice in ceviche does not kill bacteria the way heat does.", howTo: ["Cook shellfish until the shells open and the flesh is opaque."] },
  { id: "sprouts", name: "Raw sprouts", aliases: ["alfalfa", "bean sprouts", "mung bean sprouts", "clover sprouts", "radish sprouts"], category: "Food", verdict: "avoid", summary: "Raw sprouts are a common salmonella and E. coli source.", why: "Bacteria get inside the seed, so washing can't remove them.", howTo: ["Cook sprouts thoroughly, for example in a stir-fry."] },
  { id: "melon", name: "Pre-cut melon", aliases: ["cantaloupe", "melon", "honeydew", "fruit cup"], category: "Food", verdict: "limit", summary: "Cut it fresh at home and eat it within a few days.", why: "Cantaloupe has caused listeria outbreaks. The rind carries bacteria onto the flesh when it's cut.", howTo: ["Scrub the rind before cutting.", "Refrigerate cut melon and eat within 3–4 days."] },
  { id: "leftovers", name: "Leftovers", aliases: ["takeout", "meal prep"], category: "Food", verdict: "limit", summary: "Refrigerate fast, eat within 3–4 days, reheat until steaming.", why: "Listeria grows slowly even in the fridge.", howTo: ["Reheat to 165°F (74°C).", "Keep your fridge at 40°F (4°C) or below."] },
  { id: "salad-bar", name: "Buffets & salad bars", aliases: ["buffet", "salad bar", "prepared salads", "chicken salad", "egg salad"], category: "Food", verdict: "limit", summary: "Choose freshly made or hot food.", why: "Food that sits at room temperature, and deli salads, are listeria and salmonella risks.", howTo: ["Hot food should be steaming. Skip anything that's been sitting out over 2 hours."] },
  { id: "papaya", name: "Unripe (green) papaya", aliases: ["green papaya", "papaya salad", "som tam", "papaya"], category: "Food", verdict: "limit", summary: "Ripe papaya is fine; skip large amounts of green papaya.", why: "Unripe papaya contains latex, which in large amounts may trigger contractions. Ripe, orange papaya is safe and full of vitamin C." },
  { id: "pineapple", name: "Pineapple", category: "Food", verdict: "safe", summary: "Safe. The 'causes miscarriage' claim is a myth.", why: "You'd need to eat many whole pineapples at once to get a meaningful dose of bromelain. It can worsen heartburn." },
  { id: "spicy", name: "Spicy food", aliases: ["hot sauce", "chili", "curry"], category: "Food", verdict: "safe", summary: "Safe for the baby; may worsen heartburn.", why: "Spice doesn't harm the baby. It won't start labour either." },
  { id: "peanuts", name: "Peanuts & tree nuts", aliases: ["nuts", "peanut butter", "allergies"], category: "Food", verdict: "safe", summary: "No need to avoid them for allergy prevention.", why: "Avoiding allergens in pregnancy doesn't prevent allergies in the baby, unless you're allergic yourself." },
  { id: "honey", name: "Honey", category: "Food", verdict: "safe", summary: "Safe for you. Never give it to a baby under 1.", why: "Your adult gut handles botulism spores; an infant's cannot. They don't reach the baby during pregnancy." },
  { id: "sweeteners", name: "Artificial sweeteners", aliases: ["aspartame", "sucralose", "splenda", "stevia", "diet soda", "monk fruit", "saccharin"], category: "Food", verdict: "limit", summary: "FDA-approved sweeteners are OK in moderation.", why: "Approved sweeteners are considered safe within normal amounts. Saccharin crosses the placenta, so many providers suggest limiting it.", howTo: ["Avoid aspartame if you have PKU."] },
  { id: "fermented", name: "Kimchi, sauerkraut & fermented veg", aliases: ["kimchi", "sauerkraut", "pickles", "miso"], category: "Food", verdict: "safe", summary: "Safe from a reputable source, kept refrigerated.", why: "The acid in properly fermented vegetables keeps out harmful bacteria. Watch the salt if your blood pressure is high." },
  { id: "unwashed-produce", name: "Unwashed fruit & vegetables", aliases: ["produce", "salad", "lettuce", "garden vegetables"], category: "Food", verdict: "limit", summary: "Rinse everything, even if you'll peel it.", why: "Soil can carry toxoplasma and listeria.", howTo: ["Rinse under running water and scrub firm produce. No soap needed."] },
  { id: "soy", name: "Soy & tofu", aliases: ["tofu", "tempeh", "soy milk", "edamame"], category: "Food", verdict: "safe", summary: "Safe in normal food amounts.", why: "Soy foods are a good source of protein, iron and calcium. Concentrated soy isoflavone supplements haven't been studied in pregnancy." },
  { id: "licorice", name: "Black licorice (real licorice root)", aliases: ["licorice", "liquorice", "glycyrrhizin"], category: "Food", verdict: "avoid", summary: "Avoid large amounts of real licorice.", why: "Glycyrrhizin raises blood pressure and has been linked to preterm birth and effects on the child's development at high intakes.", howTo: ["Most US 'red licorice' contains no licorice root."] },

  // ---------------------------------------------------------------- Drinks
  { id: "alcohol", name: "Alcohol", aliases: ["wine", "beer", "cocktail", "champagne", "spirits", "drink"], category: "Drinks", verdict: "avoid", summary: "There's no known safe amount or time.", why: "Alcohol passes straight to the baby and can cause fetal alcohol spectrum disorders, which are lifelong but completely preventable. ACOG, CDC and the Surgeon General all say none.", howTo: ["Drinks labelled 0.0% contain no alcohol. 'Non-alcoholic' can mean up to 0.5%, so ask your provider if you're unsure.", "If you drank before you knew, stopping now still helps. Tell your provider."] },
  { id: "coffee", name: "Coffee & caffeine", aliases: ["caffeine", "latte", "espresso", "cold brew", "starbucks"], category: "Drinks", verdict: "limit", summary: "Under 200 mg a day, about one 12-oz coffee.", why: "High caffeine intake is linked to miscarriage and lower birth weight. ACOG says moderate intake under 200 mg is not a major risk.", howTo: ["Log drinks in Nutrients to keep a running caffeine total.", "Cold brew and café drinks can be much stronger than home-brewed coffee."] },
  { id: "decaf", name: "Decaf coffee", category: "Drinks", verdict: "safe", summary: "A few mg of caffeine per cup.", why: "Decaf keeps about 2–15 mg of caffeine per cup." },
  { id: "energy-drinks", name: "Energy drinks", aliases: ["red bull", "monster", "celsius", "preworkout", "pre-workout", "bang"], category: "Drinks", verdict: "avoid", summary: "Too much caffeine plus untested stimulants.", why: "One can may exceed your whole caffeine budget, and ingredients like guarana, taurine and high-dose B vitamins haven't been studied in pregnancy." },
  { id: "tea", name: "Black & green tea", aliases: ["green tea", "black tea", "matcha", "chai"], category: "Drinks", verdict: "limit", summary: "Counts toward your caffeine; matcha is strong.", why: "Black tea has about 47 mg and green tea about 28 mg per cup. Large amounts of green tea may reduce folate absorption.", howTo: ["Drink tea between meals rather than with them, since it reduces iron absorption."] },
  { id: "herbal-tea", name: "Herbal tea", aliases: ["peppermint", "chamomile", "ginger tea", "raspberry leaf", "rooibos", "hibiscus"], category: "Drinks", verdict: "ask", summary: "Ginger, peppermint and rooibos are usually fine. Ask about others.", why: "Herbs aren't regulated like medicine and many haven't been studied in pregnancy. Ginger is well studied for nausea. Red raspberry leaf is usually saved for late pregnancy and only with your provider's OK.", howTo: ["Stick to 1–2 cups a day of common, food-grade teas.", "Avoid blends 'for detox', 'cleansing' or 'weight loss'."] },
  { id: "kombucha", name: "Kombucha", category: "Drinks", verdict: "limit", summary: "Usually unpasteurized, with a little alcohol and caffeine.", why: "Unpasteurized drinks carry a small contamination risk, and home brews can reach over 1% alcohol.", howTo: ["If you drink it, choose a commercial, pasteurized brand."] },
  { id: "juice-unpasteurized", name: "Fresh-pressed or unpasteurized juice", aliases: ["cold pressed juice", "cider", "farmers market juice", "juice"], category: "Drinks", verdict: "avoid", summary: "Can carry E. coli and salmonella.", why: "Unpasteurized juice and cider skip the heat step that kills germs. US labels must carry a warning.", howTo: ["Bottled shelf-stable juices are pasteurized."] },
  { id: "soda", name: "Soda", aliases: ["coke", "pepsi", "soft drink", "pop"], category: "Drinks", verdict: "limit", summary: "Counts toward caffeine, and sugar adds up.", why: "A cola has about 34 mg of caffeine. Sugary drinks are linked to excess weight gain and gestational diabetes." },
  { id: "water", name: "Water", aliases: ["hydration", "sparkling water", "seltzer"], category: "Drinks", verdict: "safe", summary: "About 10 cups of fluids a day.", why: "You need more fluid for your extra blood volume and the amniotic fluid. Dehydration can trigger Braxton Hicks contractions." },

  // ---------------------------------------------------------------- Medicine
  { id: "prenatal-vitamin", name: "Prenatal vitamins", aliases: ["prenatal", "multivitamin", "folic acid"], category: "Medicine", verdict: "safe", summary: "Recommended daily, ideally before conception.", why: "A prenatal covers folic acid (400 mcg), iron and iodine, which are hard to get from food alone.", howTo: ["Look for 150 mcg iodine. Add DHA and choline if yours lacks them.", "Take it with food or at night if it makes you nauseous."] },
  { id: "acetaminophen", name: "Acetaminophen (Tylenol)", aliases: ["tylenol", "paracetamol", "panadol", "pain reliever", "fever", "headache"], category: "Medicine", verdict: "safe", summary: "The pain and fever reliever of choice. Use only as needed.", why: "ACOG and the Society for Maternal-Fetal Medicine still recommend it as the go-to for pain and fever in pregnancy. Untreated high fever is itself a risk to the baby. In 2025 US health officials raised a possible link with neurodevelopment; the major obstetric societies say the evidence does not show it causes harm.", howTo: ["Use the lowest dose that works for the shortest time.", "Don't exceed 3,000–4,000 mg a day. Check combination cold products, which also contain it.", "Call your provider about a fever of 100.4°F (38°C) or higher."] },
  { id: "nsaids", name: "Ibuprofen & naproxen (Advil, Aleve)", aliases: ["ibuprofen", "advil", "motrin", "naproxen", "aleve", "nsaid", "diclofenac"], category: "Medicine", verdict: "avoid", summary: "Avoid, especially from 20 weeks.", why: "The FDA warns that NSAIDs from about 20 weeks can harm the baby's kidneys and cause low amniotic fluid. From 30 weeks they can close a vital heart vessel early (the ductus arteriosus). Early-pregnancy use is also discouraged.", howTo: ["Use acetaminophen instead, unless your provider says otherwise."], timing: "From 20 weeks especially; strictly from 30 weeks" },
  { id: "aspirin", name: "Aspirin", aliases: ["baby aspirin", "low dose aspirin", "81 mg", "bayer"], category: "Medicine", verdict: "ask", summary: "Only low-dose (81 mg), and only if your provider recommends it.", why: "Regular-strength aspirin is an NSAID and should be avoided. Low-dose aspirin, started between 12 and 28 weeks (ideally before 16), lowers preeclampsia risk for people at high risk, and is prescribed for that.", timing: "Low-dose typically 12–36 weeks" },
  { id: "pepto", name: "Pepto-Bismol (bismuth subsalicylate)", aliases: ["pepto", "bismuth", "kaopectate"], category: "Medicine", verdict: "avoid", summary: "Contains a salicylate, related to aspirin.", why: "Salicylates carry the same late-pregnancy risks as NSAIDs.", howTo: ["For heartburn, use calcium antacids (Tums). For diarrhea, ask about loperamide and drink fluids."] },
  { id: "antacids", name: "Tums & calcium antacids", aliases: ["tums", "rolaids", "heartburn", "calcium carbonate", "antacid"], category: "Medicine", verdict: "safe", summary: "First choice for heartburn.", why: "Calcium carbonate isn't absorbed into the baby's bloodstream in meaningful amounts and adds calcium.", howTo: ["Take them 2 hours apart from iron supplements.", "Stay within the label's daily maximum."] },
  { id: "famotidine", name: "Famotidine (Pepcid)", aliases: ["pepcid", "h2 blocker", "omeprazole", "prilosec", "nexium", "acid reducer"], category: "Medicine", verdict: "safe", summary: "Generally considered safe if antacids aren't enough.", why: "H2 blockers like famotidine, and proton pump inhibitors like omeprazole, have reassuring pregnancy data. Tell your provider if you need them often." },
  { id: "nausea", name: "Vitamin B6 + doxylamine (for nausea)", aliases: ["unisom", "diclegis", "bonjesta", "morning sickness", "nausea", "b6", "doxylamine"], category: "Medicine", verdict: "safe", summary: "ACOG's first-line treatment for morning sickness.", why: "This combination has decades of safety data.", howTo: ["Ask your provider about dosing.", "Ginger, small frequent meals, and avoiding an empty stomach help too.", "Call if you can't keep fluids down for 24 hours. That may be hyperemesis gravidarum."] },
  { id: "antihistamines", name: "Allergy pills (Zyrtec, Claritin)", aliases: ["zyrtec", "cetirizine", "claritin", "loratadine", "allegra", "fexofenadine", "allergies", "hay fever"], category: "Medicine", verdict: "safe", summary: "Loratadine and cetirizine are the best-studied.", why: "Large studies haven't found increased birth defects with these non-drowsy antihistamines.", howTo: ["Tell your provider what you're taking.", "Avoid 'D' versions (with pseudoephedrine) unless your provider approves."] },
  { id: "diphenhydramine", name: "Diphenhydramine (Benadryl)", aliases: ["benadryl", "sleep aid", "zzzquil", "insomnia"], category: "Medicine", verdict: "safe", summary: "Generally considered safe for occasional use.", why: "It's long been used in pregnancy for allergies and occasional sleep, with reassuring data.", howTo: ["Use the lowest dose; it can cause next-day drowsiness."] },
  { id: "decongestants", name: "Decongestants (Sudafed)", aliases: ["sudafed", "pseudoephedrine", "phenylephrine", "sudafed pe", "stuffy nose", "congestion", "afrin", "oxymetazoline"], category: "Medicine", verdict: "ask", summary: "Avoid in the first trimester and with high blood pressure.", why: "Pseudoephedrine has been weakly linked to some first-trimester birth defects and raises blood pressure. Oral phenylephrine was found by the FDA in 2023 not to work. Nasal sprays like Afrin are OK for a few days but cause rebound congestion.", howTo: ["Try saline spray, a humidifier and sleeping propped up first."], timing: "Especially weeks 0–13" },
  { id: "saline", name: "Saline nasal spray", aliases: ["saline", "neti pot", "nasal rinse"], category: "Medicine", verdict: "safe", summary: "Safe for pregnancy congestion.", why: "It's just salt water. Pregnancy hormones often cause a stuffy nose.", howTo: ["Use distilled or boiled water in a neti pot, never straight from the tap."] },
  { id: "cough", name: "Cough medicine (Robitussin)", aliases: ["robitussin", "dextromethorphan", "guaifenesin", "mucinex", "dayquil", "nyquil", "cough"], category: "Medicine", verdict: "ask", summary: "Dextromethorphan is generally OK; check multi-symptom products.", why: "Dextromethorphan has reassuring data. Many multi-symptom products add decongestants, more acetaminophen, or alcohol (some NyQuil liquids).", howTo: ["Choose single-ingredient products.", "Honey and warm fluids help too."] },
  { id: "loperamide", name: "Loperamide (Imodium)", aliases: ["imodium", "diarrhea", "anti diarrheal"], category: "Medicine", verdict: "ask", summary: "Short-term use is probably OK; ask first.", why: "The data are mixed, with no clear risk. Diarrhea with fever, blood, or that lasts more than 2 days needs a call to your provider.", howTo: ["Hydration matters most."] },
  { id: "laxatives", name: "Stool softeners & fiber laxatives", aliases: ["colace", "docusate", "miralax", "metamucil", "psyllium", "constipation", "senna"], category: "Medicine", verdict: "safe", summary: "Fibre supplements, docusate and Miralax are fine.", why: "Bulk-forming fibre, docusate and polyethylene glycol (Miralax) are barely absorbed.", howTo: ["Start with fibre, fluids and walking.", "Occasional senna is OK; ask before using it regularly."] },
  { id: "hydrocortisone", name: "Hydrocortisone cream (1%)", aliases: ["cortisone", "anti itch", "itchy skin", "eczema cream"], category: "Medicine", verdict: "safe", summary: "Low-strength cream for short periods is fine.", why: "Very little is absorbed through the skin.", howTo: ["Severe itching on the palms and soles, especially at night, can signal cholestasis. Call your provider."] },
  { id: "isotretinoin", name: "Isotretinoin (Accutane)", aliases: ["accutane", "absorica", "claravis"], category: "Medicine", verdict: "avoid", summary: "Causes severe birth defects.", why: "It's among the most dangerous medicines in pregnancy. Stop it at least a month before trying to conceive (the iPLEDGE program)." },
  { id: "tetracyclines", name: "Doxycycline & tetracycline", aliases: ["doxycycline", "tetracycline", "minocycline", "acne antibiotic"], category: "Medicine", verdict: "avoid", summary: "Can stain the baby's teeth and affect bone growth.", why: "Avoid after about 15 weeks; most providers avoid them throughout. Many other antibiotics, such as penicillins and cephalosporins, are safe if you need one.", timing: "Especially after 15 weeks" },
  { id: "melatonin", name: "Melatonin", aliases: ["sleep supplement"], category: "Medicine", verdict: "ask", summary: "Not well studied in pregnancy.", why: "Doses in US supplements vary widely and aren't regulated. Ask your provider about sleep options." },
  { id: "magnesium", name: "Magnesium supplements", aliases: ["magnesium", "magnesium glycinate", "leg cramps"], category: "Medicine", verdict: "safe", summary: "Fine at normal doses (under 350 mg a day from supplements).", why: "Some people use it for leg cramps or constipation. High doses cause diarrhea." },
  { id: "high-dose-vitamin-a", name: "Vitamin A supplements & cod liver oil", aliases: ["cod liver oil", "retinol supplement", "vitamin a", "retinyl palmitate"], category: "Medicine", verdict: "avoid", summary: "Preformed vitamin A over 10,000 IU is linked to birth defects.", why: "Beta-carotene (from carrots or sweet potato) is safe. Preformed retinol is not, at high doses.", howTo: ["Get DHA from fish oil or algae oil, not cod liver oil."] },
  { id: "kelp", name: "Kelp & iodine supplements", aliases: ["kelp", "seaweed supplement", "iodine supplement"], category: "Medicine", verdict: "avoid", summary: "Kelp can deliver many times the safe iodine limit.", why: "Too much iodine can suppress the baby's thyroid. Get the recommended 150 mcg from a prenatal instead." },
  { id: "herbal-supplements", name: "Herbal supplements", aliases: ["ashwagandha", "black cohosh", "dong quai", "st johns wort", "ginseng", "echinacea", "evening primrose", "herbs"], category: "Medicine", verdict: "avoid", summary: "Most are unstudied; several are known to be risky.", why: "Black cohosh, dong quai, blue cohosh and high-dose ginseng may affect the uterus or hormones. Ashwagandha has been linked to miscarriage risk at high doses. Supplements aren't FDA-approved." },
  { id: "ssri", name: "Antidepressants (SSRIs)", aliases: ["zoloft", "sertraline", "lexapro", "escitalopram", "prozac", "fluoxetine", "antidepressant", "anxiety medication"], category: "Medicine", verdict: "ask", summary: "Don't stop on your own. Many are reasonable to continue.", why: "Untreated depression and anxiety carry real risks for you and the baby. Most SSRIs have reassuring data, and ACOG supports continuing treatment when it's needed. Stopping suddenly can cause withdrawal and relapse.", howTo: ["Talk with your prescriber about the best plan.", "If you have thoughts of harming yourself, call or text 988 (US) now."] },
  { id: "prescriptions", name: "Prescription medicines (general)", aliases: ["medication", "prescription", "blood pressure medicine", "thyroid medicine", "seizure medicine"], category: "Medicine", verdict: "ask", summary: "Never stop a prescription without talking to your provider.", why: "Many conditions, like thyroid disease, epilepsy, asthma and hypertension, need to stay controlled for the baby's sake. Some drugs (valproate, warfarin, ACE inhibitors, methotrexate, some acne and hair-loss drugs) do need switching, ideally before conception." },
  { id: "nicotine", name: "Smoking, vaping & nicotine", aliases: ["cigarettes", "vape", "juul", "nicotine pouch", "zyn", "smoking", "e-cigarette"], category: "Medicine", verdict: "avoid", summary: "Raises the risk of stillbirth, preterm birth and SIDS.", why: "Nicotine restricts blood flow to the placenta, and smoke adds carbon monoxide. Quitting at any point helps.", howTo: ["Ask your provider about quitting support. Free US quitline: 1-800-QUIT-NOW."] },
  { id: "cannabis", name: "Cannabis & CBD", aliases: ["marijuana", "weed", "thc", "edibles", "cbd", "delta 8"], category: "Medicine", verdict: "avoid", summary: "Not safe in any form, including for nausea.", why: "THC crosses the placenta and is linked to low birth weight and effects on brain development. ACOG advises against all use, including CBD, which isn't well studied.", howTo: ["Ask your provider about nausea treatments that are proven safe."] },

  // ---------------------------------------------------------------- Vaccines
  { id: "flu-vaccine", name: "Flu shot", aliases: ["influenza", "flu vaccine", "flu shot"], category: "Vaccines", verdict: "safe", summary: "Recommended in any trimester during flu season.", why: "Flu is more dangerous when you're pregnant, and your antibodies protect the baby for their first months.", howTo: ["Get the injectable shot, not the nasal spray (a live vaccine)."] },
  { id: "tdap", name: "Tdap (whooping cough)", aliases: ["whooping cough", "pertussis", "tdap", "tetanus"], category: "Vaccines", verdict: "safe", summary: "Recommended every pregnancy, at 27–36 weeks.", why: "Your antibodies pass to the baby and protect them from whooping cough, which is most deadly in newborns.", timing: "27–36 weeks, ideally early in that window" },
  { id: "rsv-vaccine", name: "RSV vaccine (Abrysvo)", aliases: ["rsv", "abrysvo", "respiratory syncytial virus"], category: "Vaccines", verdict: "safe", summary: "At 32–36 weeks, September to January.", why: "It protects your newborn from severe RSV, the top cause of infant hospitalization. Alternatively, the baby can get an RSV antibody shot after birth. You don't need both.", timing: "32 0/7 to 36 6/7 weeks, seasonal" },
  { id: "covid-vaccine", name: "COVID-19 vaccine", aliases: ["covid", "coronavirus", "booster", "mrna vaccine"], category: "Vaccines", verdict: "ask", summary: "ACOG recommends it; federal guidance changed in 2025.", why: "COVID in pregnancy raises the risk of severe illness and preterm birth. ACOG and SMFM continue to recommend vaccination in pregnancy, while the US federal schedule moved to shared decision-making in 2025. The vaccine has extensive safety data in pregnancy.", howTo: ["Discuss timing and current recommendations with your provider."] },
  { id: "live-vaccines", name: "Live vaccines (MMR, chickenpox)", aliases: ["mmr", "measles", "varicella", "chickenpox", "yellow fever", "live vaccine"], category: "Vaccines", verdict: "avoid", summary: "Wait until after delivery.", why: "Live vaccines carry a theoretical risk to the baby. If you're not immune to rubella or chickenpox, you'll be offered the vaccine after birth.", howTo: ["Avoid people with chickenpox or shingles if you're not immune."] },

  // ---------------------------------------------------------------- Beauty & skincare
  { id: "retinoids", name: "Retinol & retinoid creams", aliases: ["retinol", "tretinoin", "retin-a", "adapalene", "differin", "tazarotene", "retinoid", "anti aging"], category: "Beauty & skincare", verdict: "avoid", summary: "Pause until after pregnancy (and breastfeeding, to be safe).", why: "Oral retinoids cause birth defects. Topical absorption is low, but experts advise avoiding them to be safe.", howTo: ["Swap in azelaic acid, vitamin C, niacinamide or glycolic acid."] },
  { id: "salicylic", name: "Salicylic acid", aliases: ["bha", "acne wash", "chemical peel", "beta hydroxy"], category: "Beauty & skincare", verdict: "limit", summary: "Washes and spot treatments (2% or less) are OK. Skip peels.", why: "Small amounts on the skin are absorbed very little. High-strength peels and large areas are best avoided." },
  { id: "benzoyl", name: "Benzoyl peroxide", aliases: ["acne cream", "proactiv", "pimple"], category: "Beauty & skincare", verdict: "safe", summary: "Considered safe for pregnancy acne.", why: "About 5% is absorbed, and the body quickly breaks it down." },
  { id: "azelaic", name: "Azelaic acid", aliases: ["finacea", "rosacea", "melasma"], category: "Beauty & skincare", verdict: "safe", summary: "A go-to for acne and melasma in pregnancy.", why: "Minimal absorption, and no known risks." },
  { id: "aha", name: "Glycolic & lactic acid (AHAs)", aliases: ["glycolic", "lactic acid", "aha", "exfoliant"], category: "Beauty & skincare", verdict: "safe", summary: "Everyday-strength products are fine.", why: "Low absorption. Skin can be more sensitive in pregnancy, so patch test." },
  { id: "vitamin-c-serum", name: "Vitamin C & niacinamide serums", aliases: ["vitamin c serum", "niacinamide", "hyaluronic acid"], category: "Beauty & skincare", verdict: "safe", summary: "Safe antioxidants and hydrators.", why: "No known pregnancy risk." },
  { id: "hydroquinone", name: "Hydroquinone", aliases: ["skin lightener", "dark spots", "melasma cream"], category: "Beauty & skincare", verdict: "avoid", summary: "Up to 45% is absorbed through the skin.", why: "There's no proven harm, but it's absorbed much more than most topicals. Better to wait.", howTo: ["Use azelaic acid, vitamin C and daily sunscreen for melasma."] },
  { id: "sunscreen", name: "Sunscreen", aliases: ["spf", "mineral sunscreen", "zinc oxide", "chemical sunscreen", "oxybenzone"], category: "Beauty & skincare", verdict: "safe", summary: "Use daily. Mineral types are the most conservative choice.", why: "Sun worsens melasma ('the mask of pregnancy'). Zinc oxide and titanium dioxide aren't absorbed. Chemical filters are absorbed in small amounts with no proven harm." },
  { id: "hair-dye", name: "Hair dye & highlights", aliases: ["hair color", "bleach", "balayage", "highlights", "root touch up"], category: "Beauty & skincare", verdict: "limit", summary: "Generally fine. Many wait until after the first trimester.", why: "Very little dye is absorbed through the scalp. Highlights, which don't touch the scalp, are the lowest-exposure option.", howTo: ["Use a well-ventilated salon.", "Wear gloves if you do it yourself."] },
  { id: "keratin", name: "Keratin / Brazilian blowout", aliases: ["brazilian blowout", "keratin treatment", "hair straightening", "formaldehyde"], category: "Beauty & skincare", verdict: "avoid", summary: "Many release formaldehyde when heated.", why: "Formaldehyde is a known carcinogen and irritant, and you breathe it in during the treatment." },
  { id: "botox", name: "Botox & fillers", aliases: ["botox", "filler", "lip filler", "dysport", "injectables"], category: "Beauty & skincare", verdict: "avoid", summary: "Not studied in pregnancy. Postpone.", why: "There's no safety data, and it's cosmetic, so there's no benefit to justify the unknown risk." },
  { id: "self-tanner", name: "Self-tanner & spray tans", aliases: ["fake tan", "spray tan", "tanning lotion", "tanning bed"], category: "Beauty & skincare", verdict: "limit", summary: "Lotions are fine; avoid breathing in spray. No tanning beds.", why: "The tanning ingredient (DHA, dihydroxyacetone) barely penetrates the skin, but it shouldn't be inhaled. Tanning beds overheat you and can break down folate." },
  { id: "nails", name: "Manicures & nail polish", aliases: ["gel nails", "acrylics", "nail salon", "pedicure", "nail polish"], category: "Beauty & skincare", verdict: "safe", summary: "Fine in a well-ventilated space.", why: "Occasional exposure is low risk. Acrylic fumes are the strongest, so ventilation matters.", howTo: ["At pedicures, skip the foot spa if you have any cuts."] },
  { id: "essential-oils", name: "Essential oils", aliases: ["aromatherapy", "diffuser", "lavender oil", "tea tree", "peppermint oil", "clary sage"], category: "Beauty & skincare", verdict: "limit", summary: "Diffusing common oils is fine. Don't swallow them.", why: "Most are considered OK diluted on the skin or diffused. Avoid oils promoted to 'start labour', such as clary sage, before term, and never ingest them." },
  { id: "teeth-whitening", name: "Teeth whitening", aliases: ["whitening strips", "bleaching teeth"], category: "Beauty & skincare", verdict: "ask", summary: "Most dentists suggest waiting.", why: "It's not known to be harmful, but it's unstudied, and pregnancy gums are extra sensitive." },
  { id: "laser-hair", name: "Laser hair removal & waxing", aliases: ["laser", "waxing", "ipl", "electrolysis", "hair removal"], category: "Beauty & skincare", verdict: "limit", summary: "Waxing is fine. Most clinics postpone laser.", why: "Laser isn't known to be harmful but hasn't been studied. Pregnancy hormones make skin more prone to irritation and dark spots." },

  // ---------------------------------------------------------------- Activities
  { id: "exercise", name: "Exercise", aliases: ["workout", "gym", "walking", "swimming", "pilates", "strength training", "weights"], category: "Activities", verdict: "safe", summary: "Aim for 150 minutes a week of moderate activity.", why: "Exercise lowers the risk of gestational diabetes, preeclampsia, excess weight gain and C-section, and eases back pain.", howTo: ["You should still be able to talk during it.", "If you lifted or ran before pregnancy, you can usually continue with adjustments.", "Stop for bleeding, dizziness, chest pain, calf swelling or fluid leaking."] },
  { id: "running", name: "Running", aliases: ["jogging", "marathon", "5k"], category: "Activities", verdict: "safe", summary: "Fine if you ran before; adjust as you go.", why: "There's no evidence that running harms a healthy pregnancy. Your balance and joints change, and you'll need more fuel and water.", howTo: ["Slow down to a conversational pace, and stop racing for times late in pregnancy."] },
  { id: "contact-sports", name: "Contact & fall-risk sports", aliases: ["skiing", "horseback riding", "gymnastics", "soccer", "basketball", "climbing", "surfing", "skating", "hockey", "martial arts"], category: "Activities", verdict: "avoid", summary: "Skip activities with a risk of falls or blows to the belly.", why: "Abdominal trauma can cause placental abruption, especially after the first trimester.", howTo: ["Swimming, stationary cycling, walking and prenatal yoga are great swaps."] },
  { id: "hot-tub", name: "Hot tubs & saunas", aliases: ["jacuzzi", "sauna", "steam room", "hot bath"], category: "Activities", verdict: "avoid", summary: "Raising your core temperature is a risk, especially early on.", why: "A core temperature above 102°F (39°C) in the first trimester is linked to neural tube defects. Hot tubs get you there in 10–20 minutes.", howTo: ["Warm baths are fine. Keep the water comfortably warm, not hot."] },
  { id: "hot-yoga", name: "Hot yoga", aliases: ["bikram", "hot pilates", "heated class"], category: "Activities", verdict: "avoid", summary: "Overheating risk.", why: "Same core-temperature concern as hot tubs.", howTo: ["Prenatal or room-temperature yoga is great."] },
  { id: "lying-on-back", name: "Lying flat on your back", aliases: ["sleeping on back", "back sleeping", "supine", "sleep position"], category: "Activities", verdict: "limit", summary: "After about 28 weeks, sleep on your side when you can.", why: "Late in pregnancy the uterus can press on a major vein (the vena cava) when you lie flat, reducing blood flow. Several studies link back-sleeping in the third trimester to stillbirth.", howTo: ["Go to sleep on your side, either one. Don't worry if you wake up on your back; just roll over.", "A pillow behind your back helps."], timing: "From about 28 weeks" },
  { id: "flying", name: "Air travel", aliases: ["flying", "plane", "airport scanner", "travel"], category: "Activities", verdict: "safe", summary: "Generally fine until about 36 weeks.", why: "Cabin pressure and airport scanners are safe. The main risks are blood clots and being far from care.", howTo: ["Walk the aisle every hour or two, stay hydrated, and consider compression socks.", "Check airline rules, which often need a letter after 28 weeks.", "Check Zika and other travel advisories for your destination."], timing: "Most airlines restrict travel after 36 weeks" },
  { id: "zika", name: "Travel to Zika areas", aliases: ["zika", "mosquito"], category: "Activities", verdict: "avoid", summary: "Zika causes severe brain defects.", why: "The CDC advises pregnant people not to travel to areas with current Zika outbreaks. Partners returning from these areas should use condoms." },
  { id: "sex", name: "Sex", aliases: ["intercourse", "orgasm"], category: "Activities", verdict: "safe", summary: "Safe in a healthy pregnancy.", why: "The baby is protected by amniotic fluid and the cervix. Your provider will tell you if there's a reason to avoid it, such as placenta previa or preterm labour." },
  { id: "rollercoasters", name: "Roller coasters & thrill rides", aliases: ["amusement park", "theme park", "rides", "bumper cars"], category: "Activities", verdict: "avoid", summary: "Sudden jolts can harm the placenta.", why: "Rapid starts, stops and impact forces can cause placental abruption. Parks post warnings for this reason." },
  { id: "scuba", name: "Scuba diving", aliases: ["diving", "scuba"], category: "Activities", verdict: "avoid", summary: "The baby can't handle decompression.", why: "Gas bubbles can form in the baby's circulation. Snorkelling at the surface is fine." },
  { id: "massage", name: "Prenatal massage", aliases: ["massage", "spa"], category: "Activities", verdict: "safe", summary: "Choose a therapist trained in prenatal massage.", why: "It eases aches and stress. After the first trimester, lie on your side or use pregnancy cushions." },
  { id: "lifting", name: "Heavy lifting", aliases: ["lifting at work", "carrying toddler", "moving boxes"], category: "Activities", verdict: "limit", summary: "Use good form; reduce heavy, repetitive lifting late on.", why: "Your joints loosen and your balance shifts. Frequent heavy lifting at work is linked to a small risk increase.", howTo: ["Bend your knees, keep the load close, and exhale as you lift."] },
  { id: "seatbelt", name: "Seat belts", aliases: ["car", "driving", "seatbelt", "airbag"], category: "Activities", verdict: "safe", summary: "Always wear one, with the lap belt under your belly.", why: "Car crashes are a leading cause of injury in pregnancy. Correct belt use protects the baby.", howTo: ["Lap belt low across the hips, shoulder belt between the breasts.", "Get checked after any crash, even a minor one."] },

  // ---------------------------------------------------------------- Home & environment
  { id: "cat-litter", name: "Changing cat litter", aliases: ["cat", "litter box", "toxoplasmosis", "cat poop"], category: "Home & environment", verdict: "avoid", summary: "Hand it off if you can. You can keep the cat.", why: "Cat faeces can carry toxoplasma, which can damage the baby's brain and eyes. The parasite becomes infectious 1–5 days after the cat goes, so daily scooping lowers the risk.", howTo: ["If you must do it, wear gloves, scoop daily, and wash your hands well.", "Keep cats indoors, and don't feed them raw meat."] },
  { id: "gardening", name: "Gardening", aliases: ["soil", "yard work", "compost"], category: "Home & environment", verdict: "limit", summary: "Wear gloves. Soil can carry toxoplasma.", why: "Outdoor cats use garden soil.", howTo: ["Wear gloves, wash your hands, and wash the produce you grow."] },
  { id: "painting", name: "Painting a nursery", aliases: ["paint fumes", "paint", "nursery", "renovation", "stripping paint"], category: "Home & environment", verdict: "limit", summary: "Water-based (latex) paint with ventilation is OK. Skip old-paint scraping.", why: "Modern low-VOC paints are low risk. Sanding or scraping paint from before 1978 can release lead, which harms the baby's brain.", howTo: ["Open windows, take breaks, and avoid ladders.", "Better yet, let someone else do it."] },
  { id: "cleaning", name: "Household cleaners", aliases: ["bleach", "cleaning products", "oven cleaner", "ammonia"], category: "Home & environment", verdict: "limit", summary: "Ventilate, wear gloves, and never mix products.", why: "Normal household use is low risk. Mixing bleach with ammonia or acids makes toxic gas.", howTo: ["Gentler options like vinegar or soap and water work for most jobs."] },
  { id: "pesticides", name: "Pesticides & bug bombs", aliases: ["bug spray", "insecticide", "fogger", "weed killer", "flea treatment"], category: "Home & environment", verdict: "avoid", summary: "Avoid applying them; leave the house if someone else does.", why: "Some pesticides are linked to developmental effects." },
  { id: "insect-repellent", name: "Insect repellent (DEET)", aliases: ["deet", "picaridin", "mosquito spray", "bug repellent"], category: "Home & environment", verdict: "safe", summary: "EPA-registered repellents, used as directed, are safe.", why: "The CDC recommends DEET or picaridin in pregnancy, especially where mosquitoes spread disease." },
  { id: "rodents", name: "Pet rodents & reptiles", aliases: ["hamster", "guinea pig", "mouse", "lizard", "turtle", "snake"], category: "Home & environment", verdict: "limit", summary: "Let someone else clean the cage.", why: "Rodents can carry LCMV, a virus that causes birth defects. Reptiles carry salmonella." },
  { id: "xray", name: "X-rays & dental X-rays", aliases: ["xray", "x-ray", "dental xray", "ct scan", "radiation", "mammogram"], category: "Home & environment", verdict: "ask", summary: "Usually fine if needed. Tell them you're pregnant.", why: "Most diagnostic X-rays, including dental ones, use doses far below levels that harm a baby. Imaging of the abdomen and CT scans are weighed case by case. Routine dental care is safe and recommended." },
  { id: "mri", name: "MRI & ultrasound", aliases: ["mri", "ultrasound", "sonogram", "doppler"], category: "Home & environment", verdict: "safe", summary: "No radiation. Contrast dye (gadolinium) is usually avoided.", why: "Ultrasound and MRI don't use ionizing radiation." },
  { id: "electric-blanket", name: "Heating pads & electric blankets", aliases: ["heating pad", "electric blanket", "heat pack"], category: "Home & environment", verdict: "limit", summary: "Fine on your back or legs. Not on the belly for long.", why: "It's not about electricity; it's about raising core temperature. Avoid prolonged heat on the abdomen." },
  { id: "microwave", name: "Microwaves, Wi-Fi & phones", aliases: ["microwave", "wifi", "cell phone", "laptop", "radiation from phone"], category: "Home & environment", verdict: "safe", summary: "No evidence of harm.", why: "These emit non-ionizing energy at levels with no known effect on pregnancy." },
];

export const SAFETY_CATEGORIES: SafetyCategory[] = ["Food", "Drinks", "Medicine", "Vaccines", "Beauty & skincare", "Activities", "Home & environment"];

export const SAFETY_BY_ID: Record<string, SafetyItem> = Object.fromEntries(SAFETY.map((s) => [s.id, s]));

/** Default sources by category, used when an item has no specific entry. */
const CATEGORY_SOURCES: Record<SafetyCategory, SourceId[]> = {
  Food: ["foodsafety-pregnancy", "acog-nutrition-faq"],
  Drinks: ["acog-nutrition-faq"],
  Medicine: ["mothertobaby"],
  Vaccines: ["cdc-vaccines-pregnancy"],
  "Beauty & skincare": ["mothertobaby"],
  Activities: ["acog-co804-exercise"],
  "Home & environment": ["mothertobaby"],
};

const LISTERIA: SourceId[] = ["foodsafety-pregnancy", "cdc-listeria"];
const CAFFEINE: SourceId[] = ["acog-co462-caffeine"];
const VACCINES: SourceId[] = ["cdc-vaccines-pregnancy"];
const EXERCISE: SourceId[] = ["acog-co804-exercise"];
const TRAVEL: SourceId[] = ["acog-travel-faq"];
const TOXO: SourceId[] = ["cdc-toxoplasmosis", "foodsafety-pregnancy"];

/** The guidance behind specific verdicts. */
export const SAFETY_SOURCES: Record<string, SourceId[]> = {
  "raw-sushi": ["foodsafety-pregnancy", "cdc-listeria", "fda-epa-fish"],
  "cooked-sushi": ["fda-epa-fish", "foodsafety-pregnancy"],
  "deli-meat": LISTERIA,
  "cured-meat": [...LISTERIA, "cdc-toxoplasmosis"],
  pate: LISTERIA,
  "undercooked-meat": TOXO,
  liver: ["ods-vitamin-a"],
  "raw-eggs": ["foodsafety-pregnancy"],
  "cookie-dough": ["foodsafety-pregnancy"],
  "soft-cheese": LISTERIA,
  "queso-fresco": LISTERIA,
  "hard-cheese": LISTERIA,
  "raw-milk": LISTERIA,
  "high-mercury-fish": ["fda-epa-fish"],
  "low-mercury-fish": ["fda-epa-fish", "ods-omega3"],
  tuna: ["fda-epa-fish"],
  "smoked-salmon": LISTERIA,
  "raw-shellfish": ["foodsafety-pregnancy"],
  sprouts: ["foodsafety-pregnancy"],
  melon: LISTERIA,
  leftovers: LISTERIA,
  "salad-bar": LISTERIA,
  "unwashed-produce": TOXO,
  alcohol: ["cdc-alcohol", "acog-substances-faq"],
  coffee: CAFFEINE,
  decaf: CAFFEINE,
  "energy-drinks": CAFFEINE,
  tea: CAFFEINE,
  soda: CAFFEINE,
  "juice-unpasteurized": ["foodsafety-pregnancy"],
  water: ["nasem-dri-water"],
  "herbal-tea": ["mothertobaby"],
  kombucha: ["mothertobaby", "foodsafety-pregnancy"],
  "prenatal-vitamin": ["uspstf-folic-acid", "acog-nutrition-faq"],
  nsaids: ["fda-nsaids-20wk", "mothertobaby"],
  aspirin: ["uspstf-aspirin", "fda-nsaids-20wk"],
  "high-dose-vitamin-a": ["ods-vitamin-a"],
  kelp: ["ods-iodine", "ata-2017-thyroid"],
  ssri: ["acog-cpg5-mental-health", "mothertobaby"],
  nicotine: ["acog-substances-faq"],
  cannabis: ["acog-substances-faq"],
  "flu-vaccine": VACCINES,
  tdap: VACCINES,
  "rsv-vaccine": VACCINES,
  "covid-vaccine": VACCINES,
  "live-vaccines": VACCINES,
  exercise: EXERCISE,
  running: EXERCISE,
  "contact-sports": EXERCISE,
  "hot-yoga": EXERCISE,
  "hot-tub": [...EXERCISE, "mothertobaby"],
  scuba: EXERCISE,
  lifting: EXERCISE,
  "lying-on-back": EXERCISE,
  flying: TRAVEL,
  seatbelt: TRAVEL,
  rollercoasters: TRAVEL,
  zika: ["cdc-zika"],
  "cat-litter": ["cdc-toxoplasmosis"],
  gardening: ["cdc-toxoplasmosis"],
  xray: ["acog-co723-imaging"],
  mri: ["acog-co723-imaging"],
};

export function safetySources(item: SafetyItem): SourceId[] {
  return SAFETY_SOURCES[item.id] ?? CATEGORY_SOURCES[item.category];
}
