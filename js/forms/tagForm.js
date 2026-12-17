import { ask, reportError } from "../components/feedback.js";
import { field } from "../components/fields.js";
import { closeModal, openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { db } from "../core/database.js";
import { getTag } from "../core/query.js";
import { removeTag, saveTag } from "../services/tag.js";
import { escapeHTML } from "../utils/format.js";
import { render } from "../view.js";

export function openTagModal(tagId = null, callback = null) {
  const tag = tagId ? getTag(tagId) : null;
  const root = document.getElementById("modalRoot");
  // 如果标签弹窗由物品表单打开，先保留原弹窗 DOM，而不是用新弹窗覆盖它。
  // detach/append 可以保留原表单的输入值、焦点状态以及已绑定的事件处理器。
  const parentModal = root.firstElementChild;
  if (parentModal) root.removeChild(parentModal);

  const restoreParentModal = () => {
    root.innerHTML = "";
    if (parentModal) {
      root.appendChild(parentModal);
      parentModal.querySelector("#createTagFromItem")?.focus({ preventScroll: true });
    }
  };

  openModal(
    tag ? "编辑标签" : "新建标签",
    `
      <div class="form-grid">
        ${field("标签名称", `<input class="form-control" id="tagName" value="${escapeHTML(tag?.name || "")}">`, true)}
        ${field("标签颜色", `<input class="form-control" id="tagColor" type="color" value="${escapeHTML(tag?.color || "#6384df")}" style="height:40px;padding:4px">`)}
      </div>
    `,
    `<button class="btn" id="cancelModal">取消</button><button class="btn primary" id="saveTagBtn">保存</button>`,
  );

  // 标签弹窗关闭时恢复父级物品表单；独立打开标签管理时则正常关闭。
  const closeTagDialog = () => {
    if (parentModal) restoreParentModal();
    else closeModal();
  };
  document.getElementById("modalCloseBtn").onclick = closeTagDialog;

  document.getElementById("cancelModal").onclick = closeTagDialog;
  document.getElementById("saveTagBtn").onclick = () => {
    const name = document.getElementById("tagName").value.trim();
    const color = document.getElementById("tagColor").value;
    if (!name) return reportError("请输入标签名称", "tagName");
    if (db.tagDefinitions.some((x) => x.name === name && x.id !== tagId))
      return reportError("标签名称不能重复", "tagName");
    saveTag(tagId, name, color);
    closeTagDialog();
    if (callback) callback();
    else render();
    showToast("标签已保存");
  };
}

export async function deleteTag(tagId) {
  const tag = getTag(tagId);
  if (!tag || !(await ask(`确定删除标签「${tag.name}」吗？删除后只解除标签关联，不删除物品。`, "删除", true)))
    return;
  removeTag(tagId);
  render();
  showToast("标签已删除");
}
