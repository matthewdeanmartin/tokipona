export const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Run now, and again when any of these change. */
export function live(ids: readonly string[], update: () => void): void {
  let timer = 0;
  for (const id of ids) {
    get(id).addEventListener("input", () => {
      clearTimeout(timer);
      timer = window.setTimeout(update, 150);
    });
  }
  update();
}

export async function copy(text: string, status: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = "Copied.";
  } catch {
    status.textContent = "The browser won't let me copy. Select the text instead.";
  }
}

// Shows the controls, which are no use without a script.
document.documentElement.classList.add("js");
