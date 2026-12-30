<script setup lang="ts">
import { Plus, Minus } from "@lucide/vue";
import {
  NumberFieldRoot,
  NumberFieldInput,
  NumberFieldIncrement,
  NumberFieldDecrement,
} from "reka-ui";
defineProps<{ id: string; max?: number }>();
const model = defineModel<number>({ required: true });
</script>
<template>
  <NumberFieldRoot
    class="stepper"
    v-model="model"
    :min="1"
    :max="max"
    :step="1"
    :format-options="{ useGrouping: false }"
    ><NumberFieldDecrement
      class="btn"
      type="button"
      :id="id === 'qty' ? 'minusQty' : undefined"
      aria-label="减少"
      ><Minus :size="16" /></NumberFieldDecrement
    ><NumberFieldInput
      :id="id"
      inputmode="numeric"
      class="form-control"
      required
      aria-label="数量" /><NumberFieldIncrement
      class="btn"
      type="button"
      :id="id === 'qty' ? 'plusQty' : undefined"
      aria-label="增加"
      ><Plus :size="16" /></NumberFieldIncrement
  ></NumberFieldRoot>
</template>

<style>
.stepper {
  justify-content: center;
}
.stepper input {
  width: 110px;
  text-align: center;
}
</style>
