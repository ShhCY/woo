<script setup>
import { STATUS } from "../../js/config.js";
import { statusPopup } from "../../js/components/statusPicker.js";
import { applyItems } from "../../js/components/batch.js";
import { openQuantity } from "../../js/components/quickEdit.js";
const props = defineProps({
  item: Object,
  quantity: Boolean,
  readonly: Boolean,
});
function change(event) {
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
