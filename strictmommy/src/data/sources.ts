/**
 * Every source StrictMommy relies on. Each nutrient, safety verdict, screening
 * and calculation names the sources it follows (App Store guideline 1.4.1 asks
 * health apps to cite them, and mothers deserve to check).
 *
 * Run `npm run check:links` before each release to confirm every URL still
 * resolves; health agencies move pages often.
 */

export type SourceId =
  | "acog-co700-due-date"
  | "iom-2009-weight-gain"
  | "acog-co548-weight-gain"
  | "nasem-dri-macronutrients"
  | "nasem-dri-water"
  | "dga-2020"
  | "ods-folate"
  | "ods-iron"
  | "ods-choline"
  | "ods-omega3"
  | "ods-iodine"
  | "ods-calcium"
  | "ods-vitamin-d"
  | "ods-b12"
  | "ods-vitamin-a"
  | "uspstf-folic-acid"
  | "ata-2017-thyroid"
  | "acog-co462-caffeine"
  | "acog-nutrition-faq"
  | "fda-epa-fish"
  | "foodsafety-pregnancy"
  | "cdc-listeria"
  | "cdc-toxoplasmosis"
  | "cdc-alcohol"
  | "cdc-zika"
  | "acog-substances-faq"
  | "fda-nsaids-20wk"
  | "uspstf-aspirin"
  | "acog-cpg5-mental-health"
  | "mothertobaby"
  | "cdc-vaccines-pregnancy"
  | "acog-co804-exercise"
  | "acog-travel-faq"
  | "acog-co723-imaging"
  | "acog-pb222-hypertension"
  | "acog-pb190-gdm"
  | "ada-standards-hypoglycemia"
  | "cdc-1998-iron"
  | "acog-pb233-anemia"
  | "hadlock-1991"
  | "moore-1989-kicks"
  | "affirm-2018"
  | "acog-pb229-surveillance"
  | "acog-co797-gbs"
  | "acog-pb181-rh"
  | "acog-pb226-screening"
  | "acog-syphilis-2024"
  | "cdc-hear-her";

export type Source = {
  id: SourceId;
  /** Short title as people would recognise it. */
  title: string;
  org: string;
  year: number;
  url: string;
  /** Full reference for journal articles. */
  citation?: string;
};

export const SOURCES: Record<SourceId, Source> = {
  "acog-co700-due-date": { id: "acog-co700-due-date", title: "Methods for Estimating the Due Date (Committee Opinion 700)", org: "ACOG", year: 2017, url: "https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2017/05/methods-for-estimating-the-due-date" },
  "iom-2009-weight-gain": { id: "iom-2009-weight-gain", title: "Weight Gain During Pregnancy: Reexamining the Guidelines", org: "Institute of Medicine (National Academies)", year: 2009, url: "https://nap.nationalacademies.org/catalog/12584/weight-gain-during-pregnancy-reexamining-the-guidelines" },
  "acog-co548-weight-gain": { id: "acog-co548-weight-gain", title: "Weight Gain During Pregnancy (Committee Opinion 548)", org: "ACOG", year: 2013, url: "https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2013/01/weight-gain-during-pregnancy" },
  "nasem-dri-macronutrients": { id: "nasem-dri-macronutrients", title: "Dietary Reference Intakes for Energy, Carbohydrate, Fiber, Fat, Fatty Acids, Cholesterol, Protein, and Amino Acids", org: "National Academies", year: 2005, url: "https://nap.nationalacademies.org/catalog/10490/dietary-reference-intakes-for-energy-carbohydrate-fiber-fat-fatty-acids-cholesterol-protein-and-amino-acids" },
  "nasem-dri-water": { id: "nasem-dri-water", title: "Dietary Reference Intakes for Water, Potassium, Sodium, Chloride, and Sulfate", org: "National Academies", year: 2005, url: "https://nap.nationalacademies.org/catalog/10925/dietary-reference-intakes-for-water-potassium-sodium-chloride-and-sulfate" },
  "dga-2020": { id: "dga-2020", title: "Dietary Guidelines for Americans 2020–2025 (pregnancy and lactation)", org: "USDA & HHS", year: 2020, url: "https://www.dietaryguidelines.gov/" },
  "ods-folate": { id: "ods-folate", title: "Folate: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/" },
  "ods-iron": { id: "ods-iron", title: "Iron: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/" },
  "ods-choline": { id: "ods-choline", title: "Choline: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/Choline-HealthProfessional/" },
  "ods-omega3": { id: "ods-omega3", title: "Omega-3 Fatty Acids: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" },
  "ods-iodine": { id: "ods-iodine", title: "Iodine: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/Iodine-HealthProfessional/" },
  "ods-calcium": { id: "ods-calcium", title: "Calcium: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional/" },
  "ods-vitamin-d": { id: "ods-vitamin-d", title: "Vitamin D: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/" },
  "ods-b12": { id: "ods-b12", title: "Vitamin B12: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/" },
  "ods-vitamin-a": { id: "ods-vitamin-a", title: "Vitamin A and Carotenoids: Fact Sheet for Health Professionals", org: "NIH Office of Dietary Supplements", year: 2024, url: "https://ods.od.nih.gov/factsheets/VitaminA-HealthProfessional/" },
  "uspstf-folic-acid": { id: "uspstf-folic-acid", title: "Folic Acid Supplementation to Prevent Neural Tube Defects", org: "US Preventive Services Task Force", year: 2023, url: "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/folic-acid-for-the-prevention-of-neural-tube-defects-preventive-medication" },
  "ata-2017-thyroid": { id: "ata-2017-thyroid", title: "Guidelines for the Diagnosis and Management of Thyroid Disease During Pregnancy and the Postpartum", org: "American Thyroid Association", year: 2017, url: "https://doi.org/10.1089/thy.2016.0457", citation: "Alexander EK, et al. Thyroid. 2017;27(3):315–389." },
  "acog-co462-caffeine": { id: "acog-co462-caffeine", title: "Moderate Caffeine Consumption During Pregnancy (Committee Opinion 462)", org: "ACOG", year: 2010, url: "https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2010/08/moderate-caffeine-consumption-during-pregnancy" },
  "acog-nutrition-faq": { id: "acog-nutrition-faq", title: "Nutrition During Pregnancy (patient FAQ)", org: "ACOG", year: 2023, url: "https://www.acog.org/womens-health/faqs/nutrition-during-pregnancy" },
  "fda-epa-fish": { id: "fda-epa-fish", title: "Advice about Eating Fish", org: "FDA & EPA", year: 2022, url: "https://www.fda.gov/food/consumers/advice-about-eating-fish" },
  "foodsafety-pregnancy": { id: "foodsafety-pregnancy", title: "Food Safety for Pregnant People", org: "FoodSafety.gov (USDA, FDA, CDC)", year: 2024, url: "https://www.foodsafety.gov/people-at-risk/pregnant-women" },
  "cdc-listeria": { id: "cdc-listeria", title: "Listeria Infection (Listeriosis)", org: "CDC", year: 2024, url: "https://www.cdc.gov/listeria/" },
  "cdc-toxoplasmosis": { id: "cdc-toxoplasmosis", title: "Toxoplasmosis", org: "CDC", year: 2024, url: "https://www.cdc.gov/toxoplasmosis/" },
  "cdc-alcohol": { id: "cdc-alcohol", title: "Fetal Alcohol Spectrum Disorders: Alcohol Use During Pregnancy", org: "CDC", year: 2024, url: "https://www.cdc.gov/fasd/" },
  "cdc-zika": { id: "cdc-zika", title: "Zika Virus: Pregnancy", org: "CDC", year: 2024, url: "https://www.cdc.gov/zika/" },
  "acog-substances-faq": { id: "acog-substances-faq", title: "Tobacco, Alcohol, Drugs, and Pregnancy (patient FAQ)", org: "ACOG", year: 2023, url: "https://www.acog.org/womens-health/faqs/tobacco-alcohol-drugs-and-pregnancy" },
  "fda-nsaids-20wk": { id: "fda-nsaids-20wk", title: "FDA recommends avoiding NSAIDs in pregnancy at 20 weeks or later", org: "FDA", year: 2020, url: "https://www.fda.gov/drugs/drug-safety-and-availability/fda-recommends-avoiding-use-nsaids-pregnancy-20-weeks-or-later-because-they-can-result-low-amniotic-fluid" },
  "uspstf-aspirin": { id: "uspstf-aspirin", title: "Low-Dose Aspirin Use for the Prevention of Preeclampsia", org: "US Preventive Services Task Force", year: 2021, url: "https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/low-dose-aspirin-use-for-the-prevention-of-morbidity-and-mortality-from-preeclampsia-preventive-medication" },
  "acog-cpg5-mental-health": { id: "acog-cpg5-mental-health", title: "Treatment and Management of Mental Health Conditions During Pregnancy and Postpartum (Clinical Practice Guideline 5)", org: "ACOG", year: 2023, url: "https://www.acog.org/clinical/clinical-guidance/clinical-practice-guideline/articles/2023/06/treatment-and-management-of-mental-health-conditions-during-pregnancy-and-postpartum" },
  mothertobaby: { id: "mothertobaby", title: "MotherToBaby fact sheets (medicines, products and exposures)", org: "Organization of Teratology Information Specialists", year: 2025, url: "https://mothertobaby.org/fact-sheets/" },
  "cdc-vaccines-pregnancy": { id: "cdc-vaccines-pregnancy", title: "Vaccines During Pregnancy", org: "CDC", year: 2025, url: "https://www.cdc.gov/vaccines-pregnancy/" },
  "acog-co804-exercise": { id: "acog-co804-exercise", title: "Physical Activity and Exercise During Pregnancy and the Postpartum Period (Committee Opinion 804)", org: "ACOG", year: 2020, url: "https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2020/04/physical-activity-and-exercise-during-pregnancy-and-the-postpartum-period" },
  "acog-travel-faq": { id: "acog-travel-faq", title: "Travel During Pregnancy (patient FAQ)", org: "ACOG", year: 2023, url: "https://www.acog.org/womens-health/faqs/travel-during-pregnancy" },
  "acog-co723-imaging": { id: "acog-co723-imaging", title: "Guidelines for Diagnostic Imaging During Pregnancy and Lactation (Committee Opinion 723)", org: "ACOG", year: 2017, url: "https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2017/10/guidelines-for-diagnostic-imaging-during-pregnancy-and-lactation" },
  "acog-pb222-hypertension": { id: "acog-pb222-hypertension", title: "Gestational Hypertension and Preeclampsia (Practice Bulletin 222)", org: "ACOG", year: 2020, url: "https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2020/06/gestational-hypertension-and-preeclampsia" },
  "acog-pb190-gdm": { id: "acog-pb190-gdm", title: "Gestational Diabetes Mellitus (Practice Bulletin 190)", org: "ACOG", year: 2018, url: "https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2018/02/gestational-diabetes-mellitus" },
  "ada-standards-hypoglycemia": { id: "ada-standards-hypoglycemia", title: "Standards of Care in Diabetes: Glycemic Goals and Hypoglycemia; Management of Diabetes in Pregnancy", org: "American Diabetes Association", year: 2025, url: "https://professional.diabetes.org/standards-of-care" },
  "cdc-1998-iron": { id: "cdc-1998-iron", title: "Recommendations to Prevent and Control Iron Deficiency in the United States", org: "CDC (MMWR 47, RR-3)", year: 1998, url: "https://www.cdc.gov/mmwr/preview/mmwrhtml/00051880.htm" },
  "acog-pb233-anemia": { id: "acog-pb233-anemia", title: "Anemia in Pregnancy (Practice Bulletin 233)", org: "ACOG", year: 2021, url: "https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2021/08/anemia-in-pregnancy" },
  "hadlock-1991": { id: "hadlock-1991", title: "In utero analysis of fetal growth: a sonographic weight standard", org: "Radiology", year: 1991, url: "https://doi.org/10.1148/radiology.181.1.1887021", citation: "Hadlock FP, Harrist RB, Martinez-Poyer J. Radiology. 1991;181(1):129–133." },
  "moore-1989-kicks": { id: "moore-1989-kicks", title: "A prospective evaluation of fetal movement screening to reduce the incidence of antepartum fetal death", org: "Am J Obstet Gynecol", year: 1989, url: "https://doi.org/10.1016/0002-9378(89)90164-6", citation: "Moore TR, Piacquadio K. Am J Obstet Gynecol. 1989;160(5):1075–1080." },
  "affirm-2018": { id: "affirm-2018", title: "Awareness of fetal movements and care package to reduce fetal mortality (AFFIRM)", org: "The Lancet", year: 2018, url: "https://doi.org/10.1016/S0140-6736(18)31543-5", citation: "Norman JE, et al. Lancet. 2018;392(10158):1629–1638." },
  "acog-pb229-surveillance": { id: "acog-pb229-surveillance", title: "Antepartum Fetal Surveillance (Practice Bulletin 229)", org: "ACOG", year: 2021, url: "https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2021/06/antepartum-fetal-surveillance" },
  "acog-co797-gbs": { id: "acog-co797-gbs", title: "Prevention of Group B Streptococcal Early-Onset Disease in Newborns (Committee Opinion 797)", org: "ACOG", year: 2020, url: "https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2020/02/prevention-of-group-b-streptococcal-early-onset-disease-in-newborns" },
  "acog-pb181-rh": { id: "acog-pb181-rh", title: "Prevention of Rh D Alloimmunization (Practice Bulletin 181)", org: "ACOG", year: 2017, url: "https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2017/08/prevention-of-rh-d-alloimmunization" },
  "acog-pb226-screening": { id: "acog-pb226-screening", title: "Screening for Fetal Chromosomal Abnormalities (Practice Bulletin 226)", org: "ACOG", year: 2020, url: "https://www.acog.org/clinical/clinical-guidance/practice-bulletin/articles/2020/10/screening-for-fetal-chromosomal-abnormalities" },
  "acog-syphilis-2024": { id: "acog-syphilis-2024", title: "Screening for Syphilis in Pregnancy (Clinical Practice Advisory)", org: "ACOG", year: 2024, url: "https://www.acog.org/clinical/clinical-guidance/practice-advisory/articles/2024/04/screening-for-syphilis-in-pregnancy" },
  "cdc-hear-her": { id: "cdc-hear-her", title: "Hear Her: Urgent Maternal Warning Signs", org: "CDC", year: 2024, url: "https://www.cdc.gov/hearher/" },
};

export const ALL_SOURCES: Source[] = Object.values(SOURCES).sort((a, b) => a.org.localeCompare(b.org) || b.year - a.year);

export function sourcesFor(ids: readonly SourceId[] | undefined): Source[] {
  return (ids ?? []).map((id) => SOURCES[id]).filter(Boolean);
}

/** "ACOG, 2020" style label. */
export function sourceShort(s: Source): string {
  return `${s.org}, ${s.year}`;
}
