import { expect, test } from "vitest";
import { inventory } from "../../src/schema";
const sample = {
  version: 2,
  items: [],
  categories: [],
  systems: [],
  itemAttributes: [],
  attributeDefinitions: [],
  itemTags: [],
  tagDefinitions: [],
  extension: { color: "blue" },
};
test("保留扩展数据并拒绝未来版本", () => {
  expect(inventory.parse(sample)).toEqual(sample);
  expect(inventory.safeParse({ ...sample, version: 3 }).success).toBe(false);
});
