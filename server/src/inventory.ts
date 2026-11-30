import {
  BALANCE,
  EQUIPMENT_SLOTS,
  SHOPS,
  itemFor,
  shopPrice,
  sellPrice,
  type BagEntry,
  type Equipped,
  type Job,
  type Vendor,
} from "@last-lantern/shared";

export type Inventory = {
  bag: BagEntry[];
  equipment: Equipped[];
  gold: number;
};

function emptySlot(bag: BagEntry[]) {
  for (let slot = 0; slot < BALANCE.progression.bagSlots; slot++)
    if (!bag.some((entry) => entry.slot === slot)) return slot;
}

export function insert(bag: BagEntry[], itemId: string, count: number) {
  const item = itemFor(itemId);
  if (!item || !Number.isInteger(count) || count < 1) return false;
  const existing = bag.filter((entry) => entry.itemId === itemId);
  const capacity =
    existing.reduce((space, entry) => space + item.stack - entry.quantity, 0) +
    (BALANCE.progression.bagSlots - bag.length) * item.stack;
  if (count > capacity) return false;
  for (const entry of existing) {
    const amount = Math.min(item.stack - entry.quantity, count);
    entry.quantity += amount;
    count -= amount;
  }
  while (count) {
    const quantity = Math.min(item.stack, count);
    bag.push({ slot: emptySlot(bag)!, itemId, quantity });
    count -= quantity;
  }
  return true;
}

export function take(bag: BagEntry[], entry: BagEntry) {
  if (--entry.quantity === 0) bag.splice(bag.indexOf(entry), 1);
}

export function equip(inventory: Inventory, job: Job, entry: BagEntry) {
  const item = itemFor(entry.itemId);
  if (!item?.slot || (item.job && item.job !== job)) return false;
  const slot =
    item.slot === "ring"
      ? (["ring1", "ring2"].find(
          (ring) => !inventory.equipment.some((gear) => gear.slot === ring),
        ) ?? "ring1")
      : item.slot;
  const current = inventory.equipment.find((gear) => gear.slot === slot);
  if (current) {
    [current.itemId, entry.itemId] = [entry.itemId, current.itemId];
  } else {
    inventory.equipment.push({ slot, itemId: entry.itemId });
    take(inventory.bag, entry);
  }
  return true;
}

export function unequip(
  inventory: Inventory,
  slot: (typeof EQUIPMENT_SLOTS)[number],
) {
  const index = inventory.equipment.findIndex((entry) => entry.slot === slot);
  if (index < 0 || !insert(inventory.bag, inventory.equipment[index].itemId, 1))
    return false;
  inventory.equipment.splice(index, 1);
  return true;
}

export function buy(
  inventory: Inventory,
  vendor: Vendor,
  id: string,
  lantern: number,
) {
  const item = itemFor(id);
  if (!item || !SHOPS[vendor].stock.some((stock) => stock === id))
    return "That item is not sold here.";
  const price = shopPrice(item, lantern);
  if (inventory.gold < price) return "You need more gold.";
  if (!insert(inventory.bag, id, 1)) return "Your bag is full.";
  inventory.gold -= price;
}

export function sell(inventory: Inventory, entry: BagEntry) {
  const item = itemFor(entry.itemId);
  if (!item) return "That item cannot be sold.";
  inventory.gold += sellPrice(item);
  take(inventory.bag, entry);
}
