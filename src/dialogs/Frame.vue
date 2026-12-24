<script setup lang="ts">
import { DialogRoot, DialogContent, DialogTitle, DialogOverlay } from "reka-ui";
import { Button } from "../components/ui/button";

import { ref, onMounted, nextTick } from "vue";
import { X } from "@lucide/vue";
import { ask } from "../app/components/feedback.ts";
import { useBackDismiss } from "../app/components/overlays";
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
  busy = ref(false),
  feedback = ref<HTMLElement>();
async function cancel() {
  if (
    !busy.value &&
    (!props.dirty ||
      (await ask("当前修改尚未保存，确定放弃吗？", "放弃修改", true)))
  )
    closeModal();
}
useBackDismiss(
  () => true,
  () => {
    void cancel();
  },
);
async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    await props.submit?.();
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
    await nextTick();
    feedback.value?.focus();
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
  <DialogRoot :open="true" @update:open="!$event && cancel()"
    ><DialogOverlay class="modal-backdrop"
      ><DialogContent
        as-child
        :aria-describedby="undefined"
        @escape-key-down.stop
      >
        <form
          class="modal"
          :class="{ wide }"
          role="dialog"
          aria-modal="true"
          :aria-label="title"
          ref="root"
          @submit.prevent="save"
          @input="error = ''"
        >
          <div class="modal-header">
            <DialogTitle class="modal-title" style="flex: 1">{{
              title
            }}</DialogTitle>
            <slot name="header" />
            <Button
              variant="ghost"
              type="button"
              class="icon-btn"
              aria-label="关闭"
              data-close
              @click="cancel"
            >
              <X :size="20" />
            </Button>
          </div>
          <div class="modal-body">
            <div
              class="field-error"
              v-if="error"
              role="alert"
              ref="feedback"
              tabindex="-1"
            >
              {{ error }}
            </div>
            <slot />
          </div>
          <div v-if="!$slots.header || $slots.footer" class="modal-footer">
            <slot name="footer"
              ><Button
                variant="ghost"
                type="button"
                class="btn"
                id="cancelModal"
                @click="cancel"
              >
                {{ saveId ? "取消" : "关闭" }}</Button
              ><Button
                variant="ghost"
                v-if="saveId"
                type="submit"
                :id="saveId"
                :disabled="busy"
                class="btn primary"
              >
                {{ action || "保存" }}
              </Button></slot
            >
          </div>
        </form></DialogContent
      ></DialogOverlay
    ></DialogRoot
  >
</template>
