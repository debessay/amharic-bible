const toast = document.getElementById("toast");
const shareBtn = document.getElementById("share-btn");
const frame = document.querySelector(".pdf-frame");
const desktopReader = document.querySelector(".desktop-reader");

function showToast(message) {
  if (!toast) return;
  toast.hidden = false;
  toast.textContent = message;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    toast.hidden = true;
  }, 1800);
}

function pageUrl() {
  return `${location.origin}${location.pathname}`;
}

function isPhoneReader() {
  return window.matchMedia("(max-width: 799px), (pointer: coarse)").matches;
}

function syncReader() {
  if (!desktopReader || !frame) return;
  if (isPhoneReader()) {
    desktopReader.hidden = true;
    frame.removeAttribute("src");
  } else {
    desktopReader.hidden = false;
    if (!frame.getAttribute("src")) frame.setAttribute("src", "./Adis_Ldet_revised_v4.pdf");
  }
}

async function sharePage() {
  const url = pageUrl();
  const payload = {
    title: "አዲስ ልደት — Adis Ldet",
    text: "አዲስ ልደት · Adis Ldet by Bishop Teklemariam Gezahegn",
    url,
  };
  if (navigator.share) {
    try {
      await navigator.share(payload);
      return;
    } catch (error) {
      if (error && error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast("አገናኙ ተቀድቷል · Link copied");
  } catch {
    const fallback = document.getElementById("copy-fallback");
    const input = document.getElementById("copy-url");
    if (fallback && input) {
      fallback.hidden = false;
      input.value = url;
      input.focus();
      input.select();
    }
    showToast("አገናኙን ይቅዱ · Copy the link");
  }
}

shareBtn?.addEventListener("click", () => {
  void sharePage();
});

syncReader();
window.addEventListener("resize", syncReader);
