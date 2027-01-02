// Controlador de Toast con soporte para botón rápido "Deshacer"

export function crearToastController(elToast) {
  let timer = null;
  let currentAction = null;

  function ocultar() {
    if (!elToast) return;
    elToast.classList.add("hidden");
    elToast.classList.remove("toast-with-action");
    currentAction = null;
  }

  function mostrar(mensaje, opciones = null) {
    if (!elToast) return;
    clearTimeout(timer);
    currentAction = null;
    elToast.innerHTML = "";

    const span = document.createElement("span");
    span.className = "toast-msg";
    span.textContent = mensaje;
    elToast.appendChild(span);

    const hasAction =
      opciones &&
      typeof opciones === "object" &&
      typeof opciones.onAction === "function";

    if (hasAction) {
      elToast.classList.add("toast-with-action");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-action-btn";
      btn.textContent = opciones.actionLabel || "Deshacer";
      currentAction = opciones.onAction;
      btn.addEventListener("click", () => {
        const fn = currentAction;
        clearTimeout(timer);
        ocultar();
        if (fn) fn();
      });
      elToast.appendChild(btn);
    } else {
      elToast.classList.remove("toast-with-action");
    }

    elToast.classList.remove("hidden");
    const duracion =
      (opciones && Number(opciones.duration)) || (hasAction ? 5500 : 2500);
    timer = setTimeout(ocultar, duracion);
  }

  return { mostrar, ocultar };
}
