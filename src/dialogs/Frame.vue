<script setup lang="ts">
import { ref, onMounted } from "vue";
import { X } from "lucide-vue-next";
import { ask } from "../app/components/feedback.ts";
import { closeModal } from "../app/components/modal.ts";
const props = defineProps<{
  title: string;
  saveId?: string;
  action?: string;
  wide?: boolean;
  dirty?: boolean;
  submit?: () => void | Promise<void>;
}>();
const root = ref<HTMLElement>(),
  error = ref(""),
  busy = ref(false);
async function cancel() {
  if (
    !busy.value &&
    (!props.dirty ||
      (await ask("当前修改尚未保存，确定放弃吗？", "放弃修改", true)))
  )
    closeModal();
}
async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    await props.submit?.();
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
    root.value!.querySelector(".modal-body")!.scrollTop = 0;
  } finally {
    busy.value = false;
  }
}
onMounted(() => {
  root.value
    ?.querySelector<HTMLElement>(
      "[autofocus],input:not([type=hidden]),select,textarea",
    )
    ?.focus();
  if (!root.value?.contains(document.activeElement))
    root.value?.querySelector("button")?.focus();
});
</script>
<template>
  <div class="modal-backdrop" @click.self="cancel">
    <form
      class="modal"
      :class="{ wide }"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      ref="root"
      @submit.prevent="save"
      @input="error = ''"
      @keydown.esc.stop.prevent="cancel"
    >
      <div class="modal-header">
        <div class="modal-title" style="flex: 1">{{ title }}</div>
        <slot name="header" />
        <button
          type="button"
          class="icon-btn"
          aria-label="关闭"
          data-close
          @click="cancel"
        >
          <X :size="20" />
        </button>
      </div>
      <div class="modal-body">
        <div class="field-error" v-if="error" role="alert">{{ error }}</div>
        <slot />
      </div>
      <div v-if="!$slots.header || $slots.footer" class="modal-footer">
        <slot name="footer"
          ><button type="button" class="btn" id="cancelModal" @click="cancel">
            {{ saveId ? "取消" : "关闭" }}</button
          ><button
            v-if="saveId"
            type="submit"
            :id="saveId"
            :disabled="busy"
            class="btn primary"
          >
            {{ action || "保存" }}
          </button></slot
        >
      </div>
    </form>
  </div>
</template>
