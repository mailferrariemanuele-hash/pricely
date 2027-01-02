// Distinct refillable product categories. Do not classify hardware by the
// consumable it supports, or pet food as human food.
import {isPetFood} from "./petFood.js";
import {isHouseholdConsumable} from "./household.js";

export const COFFEE_CATEGORY = "Caffè e cialde";
export const BABY_CATEGORY = "Prima infanzia";
export const GROCERY_CATEGORY = "Alimentari";
export const OFFICE_CATEGORY = "Consumabili ufficio";
export const HYGIENE_CATEGORY = "Igiene personale";
export const RECURRING_CATEGORIES = [COFFEE_CATEGORY,BABY_CATEGORY,GROCERY_CATEGORY,OFFICE_CATEGORY,HYGIENE_CATEGORY];

export function recurringCategory(value="") {
  const title=String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  if(!title||isPetFood(title)||isHouseholdConsumable(title))return "";
  if(/\b(?:cannabis|cbd|farmac\w*|medicinal\w*|integrator\w*|vitamin\w*|dimagrant\w*|alcolic\w*|alcool|whisky|vodka|birra|vino|champagne|prosecco|liquore|tabacco|sigarette)\b/.test(title))return "";
  // For consumable searches, avoid false hits on tools, devices and pet-care articles.
  if(/\b(?:cani|gatti|cane|gatto|animali|pet|dog|cat)\b/.test(title))return "";

  const baby = /\b(?:pannolin\w*|omogeneizzat\w*|salviett\w* (?:umid\w* )?(?:per )?(?:neonat\w*|bambin\w*|baby)|baby wipes|latte (?:in polvere|formulat\w*|per neonat\w*)|pap[pe]+ per (?:neonat\w*|bambin\w*)|crema (?:per )?(?:il )?cambio pannolino|pastina per (?:neonat\w*|bambin\w*)|bagnetto (?:neonat\w*|baby))\b/;
  if(baby.test(title)&&!/\b(?:fasciatoio|passeggino|seggiolino|lettino|culla|baby monitor|borsa|dispenser|contenitore|mangiapannolini|porta pannolini)\b/.test(title)&&!/\b(?:incontinenti|incontinenza|per adulti)\b/.test(title))return BABY_CATEGORY;

  const coffee = /\b(?:caffe|coffee|espresso|decaffeinat\w*|nespresso|dolce gusto|a modo mio)\b/;
  const coffeeName = /\b(?:caffe(?: in grani| macinato| solubile)?|coffee|decaffeinat\w*)\b/;
  const coffeePortion = /\b(?:ciald\w*|capsul\w*|bustine|grani|macinat\w*|solubil\w*)\b/;
  const coffeeDevice=title.match(/\b(?:macchin\w*|caffettier\w*|moka|macinacaffe)\b/);
  const portions=title.match(coffeePortion);
  if(coffee.test(title)&&(coffeeName.test(title)||portions)&&(!coffeeDevice||(portions&&portions.index<coffeeDevice.index&&/\bcompatibil\w*\b/.test(title)))&&!/\b(?:portacapsul\w*|porta ciald\w*|porta capsul\w*|dispenser|tazz\w*|bicchier\w*|filtro|filtri|decalcific\w*|detergent\w*|ricamb\w*|cioccolat\w*|caramell\w*|biscott\w*|capsul\w* vuot\w*|capsul\w* riutilizzabil\w*)\b/.test(title))return COFFEE_CATEGORY;

  const office = /\b(?:toner|cartucc\w* (?:di )?(?:inchiostr\w*|compatibil\w*|original\w*|(?:per )?(?:stampant\w*|hp|epson|canon|brother))|inchiostr\w* (?:per )?(?:stampant\w*|hp|epson|canon|brother)|risme? (?:di )?carta|carta (?:a4|a3|per stampant\w*|fotocopi\w*|da fotocopi\w*)|etichette adesive|rotoli termici|ricaric\w* (?:penne|per penne))\b/;
  const officeMatch=title.match(office);
  const officeDevice=title.match(/\b(?:stampante laser|stampante multifunzione|stampante inkjet|stampante termica|scanner|plotter|distruggidocumenti|taglierina|etichettatrice|porta toner|contenitore (?:per )?toner|kit manutenzione)\b/);
  if(officeMatch&&(!officeDevice||officeMatch.index<officeDevice.index))return OFFICE_CATEGORY;

  const hygiene = /\b(?:dentifric\w*|collutor\w*|filo interdentale|scovolin\w*|spazzolin\w* manual\w*|spazzolin\w* da denti|rasoi? usa e getta|testin\w* (?:(?:di )?ricambio )?(?:per )?(?:spazzolin\w*|oral b|sonicare)|shampoo|balsamo (?:per )?capelli|docciaschiuma|bagnoschiuma|gel doccia|sapone (?:per )?(?:le )?mani|saponett\w*|detergent\w* (?:per )?(?:la |il |le )?(?:viso|corpo|mani|intimo)|deodorant\w*|antitraspirant\w*|lamett\w*|lame (?:da barba|di ricambio|per rasoio)|schiuma da barba|gel da barba|assorbent\w*|salvaslip|salviett\w* (?:intim\w*|struccant\w*)|pannolon\w*|proteggislip)\b/;
  if(hygiene.test(title)&&!/\b(?:deodorant\w* (?:per )?(?:ambient\w*|auto|scarpe)|shampoo (?:per )?auto|deodorant\w* (?:per )?casa|dispenser|portasapone|porta sapone|porta spazzolin\w*|rasoio elettrico|spazzolino elettrico con|pann\w* assorbent\w*|carta assorbente)\b/.test(title))return HYGIENE_CATEGORY;

  const grocery = /\b(?:pasta|spaghetti|penne rigate|fusilli|maccheroni|riso|risotto|farina|biscott\w*|frollin\w*|cracker|grissin\w*|merendin\w*|cereal\w*|muesli|granola|corn flakes|fiocchi d avena|cioccolat\w*|crema spalmabile|marmellat\w*|confettur\w*|miele|passata di pomodoro|pelati|sugo|sughi|pesto|tonno|sardine|legumi|ceci|lenticchie|fagioli|olio (?:extra vergine|extravergine|di oliva|di semi|di girasole)|aceto balsamico|frutta secca|mandorle|nocciole|pistacchi|noci|arachidi|snack|patatine|popcorn|te verde|te nero|tisane?|infusi|succhi di frutta|succo di|bevanda (?:vegetale|di avena|di soia)|latte uht|acqua minerale|zucchero|sale (?:fino|grosso)|spezie|pepe|salse|ketchup|maionese|conserve)\b/;
  if(grocery.test(title)&&!/\b(?:macchin\w*|pentol\w*|padell\w*|contenitor\w*|barattolo vuoto|porta|dispenser|stampo|impastatrice|frullatore|tritatutto|macinapepe|macinasale|cuociriso|cestino|pasta termica|pasta modellabile|pasta da modellare|pasta dentifricia|pasta abrasiva|pasta lucidante|pasta saldante|olio motore|shampoo|profumo|crema viso|crema corpo|olio di mandorle|olio mandorle|bagnoschiuma|candela|aromatizzant\w* per ambient\w*|concentrato per pulizia|insetticida|seme da piantare)\b/.test(title))return GROCERY_CATEGORY;
  return "";
}
