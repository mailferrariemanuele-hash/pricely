// Consumables that customers replenish regularly, rather than durable appliances.
export const HOUSEHOLD_CATEGORY = "Casa e detersivi";
export function isHouseholdConsumable(value="") {
  const title=String(value).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
  if(!title)return false;
  // Do not mix in personal hygiene, automotive supplies, pet products or durable cleaning tools.
  if(/\b(?:auto|automotive|carrozzeria|moto|pneumatici|cerchioni|parabrezza|cani|gatti|cane|gatto|lettiera|viso|corpo|capelli|shampoo|make up|struccante|dentifricio|docciaschiuma|sapone mani|sapone per le mani|mani|spazzolino)\b/.test(title))return false;
  if(/\b(?:robot aspirapolvere|scopa elettrica|lavapavimenti elettric\w*|pulitor\w* a vapore|idropulitr\w*|aspirapolvere cordless|aspirapolvere senza fili|dispenser|dosatore automatico|porta detersiv\w*|porta sapone|porta rotol\w*|portarotol\w*|porta spugn\w*|accessor\w* per lavatrice|ricamb\w* per lavastoviglie)\b/.test(title))return false;
  const consumable=title.match(/\b(?:detersiv\w*|ammorbident\w*|smacchiator\w*|sgrassator\w*|candeggin\w*|anticalcar\w*|cura lavatric\w*|cura lavastovigl\w*|brillantant\w*|disincrostant\w*|pulitore (?:wc|bagno|forno|vetri|paviment\w*|superfici)|detergent\w* (?:per )?(?:la |il |i |le )?(?:casa|bucato|lavatrice|lavastoviglie|piatti|paviment\w*|bagno|cucina|vetri|wc|superfici|multiuso)|(?:pastigli\w*|tabs|capsul\w*|pods|gel|sale) (?:per )?(?:la )?lavastoviglie|(?:capsul\w*|pods|fogli\w*) (?:per )?(?:la )?(?:lavatrice|bucato)|(?:carta igienica|carta cucina|carta da cucina|rotol\w* da cucina|asciugatutt\w*|sacchett\w* (?:per )?(?:la )?(?:spazzatura|immondizia|rifiuti)|sacc\w* (?:per )?(?:la )?(?:spazzatura|immondizia|rifiuti)|spugn\w* (?:per )?(?:i )?(?:piatti|stoviglie|pulizia|cucina)|pann\w* (?:in )?microfibra|pann\w* (?:umid\w*|catturapolvere|per paviment\w*)|ricaric\w* (?:microfibra )?catturapolvere|salviett\w* (?:per )?(?:la )?(?:pulizia|superfici)|ricaric\w* (?:per )?(?:profumator\w*|deodorant\w*) (?:per )?ambient\w*|deodorant\w* (?:per )?ambient\w*|profumator\w* (?:per )?ambient\w*|guant\w* (?:per )?(?:la )?pulizia))\b/);
  if(!consumable)return false;
  // An appliance may mention included detergent or compatibility. The product
  // itself has to be the consumable, not an appliance with a consumable feature.
  const appliance=title.match(/\b(?:lavatrice|lavastoviglie|asciugatrice|aspirapolvere|lavapavimenti|ferro da stiro)\b/);
  if(appliance && appliance.index<consumable.index&&!/\b(?:ricaric\w*|pann\w* (?:umid\w*|catturapolvere|per paviment\w*))\b/.test(title))return false;
  return true;
}
