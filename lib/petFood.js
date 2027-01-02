// Food and edible treats for pets, not general pet accessories.
export const PET_FOOD_CATEGORY = "Cibo per animali";

export function isPetFood(value = "") {
  const title = String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  if (!title) return false;
  const animal = /\b(?:can[ei]|gatt[oi]|cucciol[oi]|kitten|puppy|dog|cat|animali|pet|conigli(?:o)?|roditor[ei]|cricet[oi]|cavi[ae]|uccell[oi]|pappagall[oi]|canarin[oi]|pesci|tartarugh[ae])\b/;
  const food = /\b(?:cibo|aliment[oi]|alimentazione|mangim[ei]|crocchett[ae]|croccantin[oi]|pate|bocconcin[oi]|umido|secco|snack|biscott[oi]|premiett[oi]|bastoncin[oi]|treats|food|pellet|miscela di semi|semi|fiocchi|bustine|masticativ[oi]|chews)\b/;
  const foodMatch = title.match(food);
  if (!foodMatch || !animal.test(title)) return false;
  // Do not mistake storage or serving devices for the food they hold.
  const accessory = title.match(/\b(?:lettier[ae]|cuccia|cucce|guinzagl[io]+|collar[ei]|pettorin[ae]|ciotol[ae]|distributore|dispenser|mangiatoia|contenitore|porta crocchette|porta snack|portacrocchette|giocattol[oi]|tiragraffi|gabbia|acquario|shampoo|integrator[ei])\b/);
  if (accessory && accessory.index <= foodMatch.index) return false;
  return true;
}
