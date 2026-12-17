import test from "node:test";
import assert from "node:assert/strict";
import { collection } from "../src/collection.ts";
import { maps } from "../src/game.ts";
import { vessel } from "../src/ship.ts";
import {
  balance,
  buy,
  goods,
  prices,
  restoreShop,
  toggleFitting,
} from "../src/trade.ts";

const product = (id) => goods.find((item) => item.id === id);
const duck = product("duck");
const anchor = product("anchor");

test("the first 25 campaign maps fund every cosmetic with 100 coins left", () => {
  assert.deepEqual(prices, { flag: 60, hull: 140, sail: 250, figurehead: 350 });
  assert.equal(new Set(goods.map((item) => item.id)).size, 12);
  const earned = collection(maps.slice(0,25).map(() => 3)).earned;
  let shop = restoreShop();
  for (const slot of Object.keys(prices)) {
    const group = goods.filter((item) => item.slot === slot);
    assert.equal(group.length, 3);
    for (const item of group) {
      shop = buy(shop, earned, item);
      assert.equal(shop.equipped[slot], item.id);
      assert.equal(shop.paid[item.id], prices[slot]);
    }
  }
  assert.equal(balance(earned, shop), 100);
  assert.equal(earned, 2500);
  assert.deepEqual(restoreShop(JSON.parse(JSON.stringify(shop))), shop);
});

test("purchases require funds and a new item, equipment changes are free", () => {
  const blank = restoreShop();
  assert.equal(buy(blank, 349, duck), undefined);
  assert.equal(toggleFitting(blank, duck), undefined);
  const first = buy(blank, 350, duck);
  assert.equal(balance(350, first), 0);
  assert.equal(buy(first, 409, anchor), undefined);
  assert.equal(buy(first, 840, duck), undefined);
  assert.equal(balance(840, first), 490);
  assert.deepEqual(blank, { paid: {}, equipped: {} });
  const two = buy(first, 840, anchor);
  const octopus = product("octopus");
  const three = buy(two, 840, octopus);
  assert.deepEqual(three.equipped, { flag: "anchor", figurehead: "octopus" });
  const switched = toggleFitting(three, duck);
  assert.deepEqual(switched.equipped, two.equipped);
  const original = toggleFitting(switched, duck);
  assert.deepEqual(original.equipped, { flag: "anchor" });
  assert.equal(balance(840, original), 80);
  assert.deepEqual(original.paid, three.paid);
});

test("restore accepts only owned items in their own slots and honors historical prices", () => {
  const shop = restoreShop({
    paid: { anchor: 50, duck: -1, skull: 3.5, retired: 100 },
    equipped: { flag: "anchor", figurehead: "duck", hull: "anchor" },
  });
  assert.deepEqual(shop, {
    paid: { anchor: 50 },
    equipped: { flag: "anchor" },
  });
  const best = maps.map((_, i) => (i === 0 ? 2 : 0));
  assert.equal(balance(collection(best).earned, shop), 10);
  best[0] = 3;
  assert.equal(balance(collection(best).earned, shop), 50);
});

test("fittings follow every hull, leaving the inspection ring and free set rewards intact", () => {
  const outfit = {
    flag: "anchor",
    hull: "lagoon",
    sail: "sunshine",
    figurehead: "duck",
  };
  for (let clears = 0; clears <= maps.length; clears++) {
    const fleet = collection(maps.map((_, i) => (i < clears ? 3 : 0)));
    const prizes = [0, 1, 2, 3, 4];
    const original = vessel(fleet, prizes, 0);
    const dressed = vessel(fleet, prizes, 0, outfit);
    assert.doesNotMatch(original, /data-fitting/);
    for (const id of ["anchor", "lagoon", "duck"])
      assert.ok(dressed.includes('data-fitting="' + id + '"'));
    assert.equal(dressed.includes('data-fitting="sunshine"'), clears >= 6);
    assert.equal(dressed.includes('class="inspection"'), clears > 0);
    assert.deepEqual(
      dressed.match(/data-decoration="\d+"/g),
      original.match(/data-decoration="\d+"/g),
    );
  }
});
