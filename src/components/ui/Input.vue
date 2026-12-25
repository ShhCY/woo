<script setup lang="ts">
import { useTemplateRef, type HTMLAttributes } from "vue";
import { useVModel } from "@vueuse/core";
import { cn } from "./cn";

const props = defineProps<{
  defaultValue?: string | number;
  modelValue?: string | number;
  class?: HTMLAttributes["class"];
}>();

const emits = defineEmits<{
  (e: "update:modelValue", payload: string | number): void;
}>();

const field = useTemplateRef<HTMLInputElement>("field");
defineExpose({
  focusAndSelect() {
    field.value?.focus();
    field.value?.select();
    field.value?.scrollIntoView({ block: "center" });
  },
});
const modelValue = useVModel(props, "modelValue", emits, {
  passive: true,
  defaultValue: props.defaultValue,
});
</script>

<template>
  <input
    ref="field"
    v-model="modelValue"
    data-slot="input"
    :class="cn(' woo-field', props.class)"
  />
</template>
