export function showPopup(message, type = "info") {
    let container = document.querySelector(".popup-toast-container");
    if (!container) {
        container = document.createElement("div");
        container.className = "popup-toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `popup-toast ${type}`;
    const icon = type === "success" ? "✓" : type === "error" ? "✕" : "ℹ";
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.25s ease";
        setTimeout(() => toast.remove(), 260);
    }, 2800);
}
window.showPopup = showPopup;
