import { reactive } from "vue";
export const state = reactive({
  page: "home",
  overviewList: "",
  systemId: null,
  categoryId: null,
  keyword: "",
  statuses: [],
  tagIds: [],
  tagMatch: "OR",
  view: "list",
  sort: "updatedAt-desc",
  selectedItemId: null,
  expandedCategories: new Set(),
  categoryTreeMode: false,
  selection: null,
});
