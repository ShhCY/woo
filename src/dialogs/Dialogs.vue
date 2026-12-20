<script setup lang="ts">
import { ref, watchPostEffect, onErrorCaptured } from "vue";
import { panels, closeModal } from "../app/components/modal.ts";
import {
  notice,
  failed,
  question,
  reportError,
} from "../app/components/feedback.ts";
import { menu } from "../app/components/menu.ts";
import { offlineStatus } from "../app/pwa/install.ts";
import ChoiceMenu from "./ChoiceMenu.vue";
import Frame from "./Frame.vue";
import ItemForm from "./ItemForm.vue";
import DefinitionForm from "./DefinitionForm.vue";
import Manager from "./Manager.vue";
import Pending from "./Pending.vue";
import Detail from "./Detail.vue";
import Operations from "./Operations.vue";
const dialog = ref<HTMLDialogElement>();
watchPostEffect(() => {
  if (question.value && dialog.value && !dialog.value.open)
    dialog.value.showModal();
});
function answer() {
  const q = question.value;
  question.value = undefined;
  q?.resolve(dialog.value?.returnValue === "ok");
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
      <Pending
        v-else-if="data.kind === 'pending'"
        :code="data.code"
        @view="data.view"
      /><Detail v-else-if="data.kind === 'detail'" :item="data.item" />
      <Frame v-else-if="data.kind === 'install'" title="安装东西"
        ><p>{{ data.instructions }}</p>
        <div v-if="offlineStatus" class="sync-note">{{ offlineStatus }}</div>
        <template #footer
          ><button
            class="btn primary"
            id="installDone"
            type="button"
            @click="closeModal"
          >
            知道了
          </button></template
        ></Frame
      >
      <Operations v-else :panel="data" />
    </div>
    <ChoiceMenu
      v-if="menu"
      :key="menu.anchor.id || menu.anchor.textContent || 'menu'"
    />
    <dialog
      v-if="question"
      ref="dialog"
      class="confirm-dialog"
      aria-labelledby="confirmTitle"
      aria-describedby="confirmMessage"
      @close="answer"
    >
      <div class="modal-title" id="confirmTitle">
        {{ question.info?.title ?? question.action }}
      </div>
      <p id="confirmMessage">{{ question.message }}</p>
      <template v-if="question.info"
        ><dl class="reference-counts">
          <div v-for="[label, count] in question.info.rows" :key="label">
            <dt>{{ label }}</dt>
            <dd>{{ count }}</dd>
          </div>
        </dl>
        <p class="muted reference-hint">{{ question.info.hint }}</p></template
      >
      <form v-if="question.info" method="dialog">
        <button class="btn primary" autofocus value="ok">
          {{ question.action }}
        </button>
      </form>
      <form v-else method="dialog">
        <button class="btn" autofocus value="cancel">取消</button
        ><button
          class="btn"
          :class="question.danger ? 'danger' : 'primary'"
          value="ok"
        >
          {{ question.action }}
        </button>
      </form>
    </dialog>
    <div id="toastRoot" aria-live="polite">
      <div v-if="notice" class="toast" :role="failed ? 'alert' : 'status'">
        {{ notice }}
        <button class="btn small" v-if="failed" @click="notice = ''">
          关闭
        </button>
      </div>
    </div>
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
  color: #525d6c;
}
@media (max-width: 480px) {
  .reference-hint + form .btn {
    width: 100%;
    min-height: 44px;
  }
}
</style>
