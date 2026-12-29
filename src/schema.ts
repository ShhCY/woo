import { z } from "zod";
const id = z.string().min(1);
const timestamp = z.union([
  z.iso.datetime({ offset: true, local: true }),
  z.iso.date(),
]);
const entity = z.looseObject({
  id,
  name: z.string().min(1),
  createdAt: timestamp.optional(),
  updatedAt: timestamp.optional(),
});
const ordered = entity.extend({ order: z.int(), description: z.string() });
export const inventory = z.looseObject({
  version: z.literal(2),
  systems: ordered.array(),
  categories: ordered.extend({ systemId: id, parentId: id.nullable() }).array(),
  tagDefinitions: entity.extend({ color: z.string() }).array(),
  attributeDefinitions: ordered
    .extend({
      systemId: id.nullable(),
      categoryId: id.nullable(),
      required: z.boolean(),
      options: z.string().array().nullable(),
      dataType: z.string(),
    })
    .array(),
  items: entity
    .extend({
      systemId: id,
      categoryId: id.nullable(),
      description: z.string(),
      avatar: z.string().optional(),
      createdAt: timestamp,
      updatedAt: timestamp,
      quantity: z.int().positive(),
      status: z.int().min(0).max(4),
      archivedAt: timestamp.nullable(),
      deletedAt: timestamp.nullable(),
      archiveNote: z.string().nullable(),
      archiveReason: z.string().nullable(),
      sourceItemId: z.string().nullable(),
    })
    .array(),
  itemTags: z.looseObject({ itemId: id, tagId: id }).array(),
  itemAttributes: z
    .looseObject({
      id,
      itemId: id,
      attributeId: id,
      value: z.union([
        z.string(),
        z.number(),
        z.boolean(),
        z.string().array(),
        z.null(),
      ]),
    })
    .array(),
});
export type Data = z.infer<typeof inventory>;
