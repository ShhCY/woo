import type { ItemSort } from "./services/search";
import { defineStore } from "pinia";
import { pinia } from "../pinia.ts";
export const state = defineStore("preferences", {
  state: () => ({
    page: "home",
    overviewList: "",
    searchArchives: false,
    systemId: null as string | null,
    categoryId: null as string | null,
    categoryScope: "all" as "all" | "categorized" | "uncategorized",
    excludeTags: false,
    excludeStatus: false,
    keyword: "",
    statuses: [] as string[],
    tagIds: [] as string[],
    tagMatch: "OR" as "OR" | "AND",
    view: "list" as "list" | "card",
    sort: "updatedAt-desc" as ItemSort,
    selectedItemId: null as string | null,
    expandedCategories: new Set<string>(),
    categoryTreeMode: false,
    selection: null as Set<string> | null,
  }),
})(pinia);
