import { collator } from "../app/services/search";
import { computed, ref } from "vue";
import { db } from "../app/core/database";
import { reasonName } from "../app/core/lifecycle";
export function useRecords(trash: boolean) {
  const date = (i: Item) => (trash ? i.deletedAt : i.archivedAt) ?? "";
  const all = computed(() =>
    db.items.filter((i) => date(i) && (trash || !i.deletedAt)),
  );
  const keyword = ref(""),
    system = ref(""),
    reason = ref(""),
    sort = ref(0);
  const rows = computed(() =>
    all.value
      .filter(
        (i) =>
          [
            i.name,
            i.description,
            i.archiveNote,
            i.archiveReason,
            reasonName(i.archiveReason),
          ]
            .join(" ")
            .toLowerCase()
            .includes(keyword.value.trim().toLowerCase()) &&
          (!system.value || i.systemId === system.value) &&
          (!reason.value || reasonName(i.archiveReason) === reason.value),
      )
      .sort((a, b) =>
        sort.value === 2
          ? collator.compare(a.name, b.name)
          : (Date.parse(date(a)) - Date.parse(date(b))) *
            (sort.value === 1 ? 1 : -1),
      ),
  );
  return { date, all, keyword, system, reason, sort, rows };
}
