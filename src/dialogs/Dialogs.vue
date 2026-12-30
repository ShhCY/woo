<script setup lang="ts">
import { Button } from "../components/ui/button";

import { Toaster } from "vue-sonner";
import "vue-sonner/style.css";
import {
  AlertDialogRoot,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogCancel,
} from "reka-ui";
import { onErrorCaptured } from "vue";
import { panels, closeModal } from "../app/components/modal.ts";
import { question, reportError } from "../app/components/feedback.ts";
import { menu } from "../app/components/menu.ts";
import { offlineStatus } from "../app/pwa/install.ts";
import Shortcuts from "./Shortcuts.vue";
import ChoiceMenu from "./ChoiceMenu.vue";
import Frame from "./Frame.vue";
import ItemForm from "./ItemForm.vue";
import DefinitionForm from "./DefinitionForm.vue";
import Manager from "./Manager.vue";

import Detail from "./Detail.vue";
import Operations from "./Operations.vue";
function answer(ok = false) {
  const q = question.value;
  question.value = undefined;
  q?.resolve(ok);
}
onErrorCaptured((e) => {
  reportError(String(e));
  return false;
});
</script>
<template>
  <Teleport to="body">
    <div
      v-for="({ key, data }, i) in panels"
      :key="key"
      v-show="i === panels.length - 1"
      :inert="i !== panels.length - 1"
      class="dialog-layer"
    >
      <ItemForm v-if="data.kind === 'item'" :panel="data" />
      <DefinitionForm v-else-if="data.kind === 'definition'" :panel="data" />
      <Manager v-else-if="data.kind === 'manager'" :system-id="data.systemId" />
      <Detail v-else-if="data.kind === 'detail'" :item="data.item" />
      <Frame v-else-if="data.kind === 'install'" title="安装东西"
        ><p>{{ data.instructions }}</p>
        <div v-if="offlineStatus" class="sync-note">{{ offlineStatus }}</div>
        <template #footer
          ><Button
            variant="primary"
            id="installDone"
            type="button"
            @click="closeModal"
          >
            知道了
          </Button></template
        ></Frame
      >
      <Shortcuts v-else-if="data.kind === 'shortcuts'" /><Operations
        v-else
        :panel="data"
      />
    </div>
    <ChoiceMenu
      v-if="menu"
      :key="menu.anchor.id || menu.anchor.textContent || 'menu'"
    />
    <AlertDialogRoot
      v-if="question"
      :open="true"
      @update:open="!$event && answer()"
      ><AlertDialogOverlay class="woo-alert-layer" /><AlertDialogContent
        class="confirm-dialog"
        @escape-key-down.stop
        ><AlertDialogTitle class="modal-title">{{
          question.info?.title ?? question.action
        }}</AlertDialogTitle
        ><AlertDialogDescription id="confirmMessage">{{
          question.message
        }}</AlertDialogDescription>
        <template v-if="question.info"
          ><dl class="reference-counts">
            <div v-for="[label, count] in question.info.rows" :key="label">
              <dt>{{ label }}</dt>
              <dd>{{ count }}</dd>
            </div>
          </dl>
          <p class="muted reference-hint">{{ question.info.hint }}</p></template
        >
        <div class="woo-alert-actions">
          <AlertDialogCancel
            v-if="!question.info"
            class="btn"
            value="cancel"
            @click="answer()"
            >取消</AlertDialogCancel
          ><Button
            :variant="question.danger ? 'danger' : 'primary'"
            value="ok"
            @click="answer(true)"
          >
            {{ question.action }}
          </Button>
        </div></AlertDialogContent
      ></AlertDialogRoot
    ><Toaster
      position="bottom-center"
      :visible-toasts="3"
      :toast-options="{ style: { fontFamily: 'inherit' } }"
    />
  </Teleport>
</template>
<style scoped>
.reference-counts {
  margin: 16px 0;
  padding: 4px 14px;
  background: var(--bg);
  border-radius: var(--radius);
}
.reference-counts div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 40px;
  gap: 12px;
}
.reference-counts dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.reference-hint {
  font-size: 13px;
  color: var(--icon-color);
}
@media (max-width: 480px) {
  .reference-hint + .woo-alert-actions .btn {
    width: 100%;
    min-height: 44px;
  }
}
</style>

<style>
.confirm-dialog {
  z-index: 600;
  width: min(400px, 92vw);
  max-height: 90dvh;
  padding: var(--space-panel);
  color: var(--text);
  border: 1px solid var(--line);
  overflow-wrap: anywhere;
}
.confirm-dialog p {
  white-space: pre-line;
  line-height: 1.6;
}
.confirm-dialog .btn.danger {
  background: var(--red);
  color: var(--surface);
}
.confirm-dialog button.btn.danger:enabled:is(:hover, :active) {
  background: var(--danger-active);
}
.woo-alert-layer {
  position: fixed;
  inset: 0;
  background: var(--overlay);
  z-index: 4000;
}
div.confirm-dialog {
  position: fixed;
  z-index: 4010;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  margin: 0;
  background: var(--surface);
  overflow: auto;
}
.woo-alert-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}
</style>
