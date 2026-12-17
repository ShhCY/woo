// 原生 dialog 提供焦点隔离、Esc 取消与焦点恢复。动态内容只写入 textContent。
export function ask(message, action = "确认", danger = false) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("aria-labelledby", "confirmTitle");
    dialog.setAttribute("aria-describedby", "confirmMessage");
    dialog.innerHTML = `<div class="modal-title" id="confirmTitle"></div>
      <p id="confirmMessage"></p><form method="dialog">
      <button class="btn" autofocus value="cancel">取消</button>
      <button class="btn ${danger ? "danger" : "primary"}" value="ok"></button></form>`;
    dialog.querySelector(".modal-title").textContent = action;
    dialog.querySelector("p").textContent = message;
    dialog.querySelector('[value="ok"]').textContent = action;
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === "ok");
    };
    document.body.append(dialog);
    dialog.showModal();
  });
}

export function reportError(message, control) {
  const field = typeof control === "string" ? document.getElementById(control) : control;
  const body = document.querySelector(".modal-body");
  const parent = field?.closest(".form-group") || body;
  const error = document.createElement("div");
  error.setAttribute("role", "alert");
  error.textContent = message;
  if (!parent) {
    error.className = "toast";
    const close = document.createElement("button");
    close.className = "btn small";
    close.textContent = "关闭";
    close.onclick = () => error.remove();
    error.append(" ", close);
    document.getElementById("toastRoot").replaceChildren(error);
    return;
  }
  body.querySelector(".field-error")?.remove();
  body.querySelector("[aria-invalid]")?.removeAttribute("aria-invalid");
  error.className = "field-error";
  parent.append(error);
  const target = field?.hidden ? document.getElementById(field.id + "Button") : field;
  target?.setAttribute("aria-invalid", "true");
  target?.focus();
  error.scrollIntoView({ block: "nearest" });
  const clear = () => {
    error.remove();
    target?.removeAttribute("aria-invalid");
  };
  (field || body).addEventListener("change", clear, { once: true });
  (field || body).addEventListener("input", clear, { once: true });
}
