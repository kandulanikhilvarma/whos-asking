/** True when the visitor has asked for less motion, here or in their system settings. */
export const calm = () =>
  document.documentElement.dataset.still !== undefined || matchMedia("(prefers-reduced-motion: reduce)").matches;
