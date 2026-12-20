<script setup lang="ts">
import { STATUS } from "../app/config.ts";
import { statusPopup } from "../app/components/menu.ts";
import { openQuantity, applyItems } from "../app/components/batch.ts";

const props = defineProps<{
  item: Item;
  quantity?: boolean;
  readonly?: boolean;
}>();
function change(event: MouseEvent) {
  const item = props.item;
  if (props.quantity) return openQuantity(item);
  statusPopup(event.currentTarget, item.status, (value) =>
    applyItems([item], "status", value),
  );
}
</script>
<template>
  <component
    :is="readonly ? 'span' : 'button'"
    :class="{ quick: !readonly, 'quick-status': !quantity && !readonly }"
    :aria-label="
      readonly
        ? undefined
        : quantity
          ? '修改数量，当前 ' + item.quantity
          : '修改状态，当前' + STATUS[item.status].name
    "
    :aria-haspopup="!quantity && !readonly ? 'menu' : undefined"
    :data-quantity="quantity ? '' : undefined"
    @click="!readonly && ($event.stopPropagation(), change($event))"
    ><template v-if="quantity">× {{ item.quantity }}</template
    ><span v-else :class="['status', STATUS[item.status].className]">{{
      STATUS[item.status].name
    }}</span></component
  >
</template>
