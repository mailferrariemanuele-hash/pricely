import test from "node:test";
import assert from "node:assert/strict";
import { CATEGORY_PREFERENCES_KEY, normalizePreferred, prioritizeCategories, readPreferredCategories, writePreferredCategories } from "../src/categoryPreferences.js";

const categories = [["Tutte",0],["Elettronica",1],["Casa e cucina",2],["Casa e detersivi",3],["Moda",4],["Sport e tempo libero",5]];
const ids = value => value.map(([id]) => id);
test("keeps all categories, placing preferences in selected order after Tutte", () => {
  assert.deepEqual(ids(prioritizeCategories(categories, ["Sport e tempo libero","Casa e detersivi"])), ["Tutte","Sport e tempo libero","Casa e detersivi","Elettronica","Casa e cucina","Moda"]);
  assert.deepEqual(prioritizeCategories(categories, []), categories);
});
test("rejects unknown, duplicate, malformed and all-category values", () => {
  assert.deepEqual(normalizePreferred(["Moda","Tutte","Moda",null,5,"Altre"], categories), ["Moda"]);
  assert.deepEqual(normalizePreferred("Moda", categories), []);
});
test("saves, reloads and resets preferences without affecting other storage keys", () => {
  const data = new Map([["pricely_saved","[1]"]]);
  const storage = {getItem: key => data.get(key),setItem: (key,value) => data.set(key,value)};
  assert.deepEqual(readPreferredCategories(categories,storage), []);
  assert.equal(writePreferredCategories(["Casa e detersivi","Moda"],categories,storage), true);
  assert.deepEqual(readPreferredCategories(categories,storage), ["Casa e detersivi","Moda"]);
  assert.equal(writePreferredCategories([],categories,storage), true);
  assert.deepEqual(readPreferredCategories(categories,storage), []);
  assert.equal(data.get("pricely_saved"), "[1]");
  data.set(CATEGORY_PREFERENCES_KEY,"invalid");
  assert.deepEqual(readPreferredCategories(categories,storage), []);
});
test("works with storage blocked", () => {
  const storage={getItem(){throw Error("blocked")},setItem(){throw Error("blocked")}};
  assert.deepEqual(readPreferredCategories(categories,storage), []);
  assert.equal(writePreferredCategories(["Moda"],categories,storage), false);
});
