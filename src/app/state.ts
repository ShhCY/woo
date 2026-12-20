import { defineStore } from "pinia";
import { pinia } from "../pinia.ts";
export const state = defineStore("preferences", {
  state: () => ({
    page: "home",
    overviewList: "",
    searchArchives: false,
    systemId: null as string | null,
    categoryId: null as string | null,
    keyword: "",
    statuses: [] as string[],
    tagIds: [] as string[],
    tagMatch: "OR",
    view: "list",
    sort: "updatedAt-desc",
    selectedItemId: null as string | null,
    expandedCategories: new Set<string>(),
    categoryTreeMode: false,
    selection: null as Set<string> | null,
  }),
})(pinia);
