import { z } from "zod";
const id = z.string().min(1);
const entity = z.looseObject({ id, name: z.string().min(1) });
export const inventory = z.looseObject({
  version: z.literal(2),
  systems: entity.array(),
  categories: entity.extend({ systemId: id }).array(),
  tagDefinitions: entity.array(),
  attributeDefinitions: entity.array(),
  items: entity
    .extend({
      systemId: id,
      quantity: z.int().positive(),
      status: z.int().min(0).max(4),
      archivedAt: z.string().nullable(),
      deletedAt: z.string().nullable(),
      archiveNote: z.string().nullable(),
      archiveReason: z.string().nullable(),
      sourceItemId: z.string().nullable(),
    })
    .array(),
  itemTags: z.looseObject({ itemId: id, tagId: id }).array(),
  itemAttributes: z.looseObject({ id, itemId: id, attributeId: id }).array(),
});
export type Inventory = z.infer<typeof inventory>;
