// Tab inside an open view: moves focus to the next (Shift: previous) control and wraps at the ends.
// Every step is made here, not only the wrap: Safari on a Mac leaves buttons out of its own Tab order, so focus walked out.
export function keepFocus(e, root, selector) {
  const items = [...root.querySelectorAll(selector)].filter((el) => !el.hidden && !el.disabled && el.offsetParent !== null);
  if (!items.length) return;
  e.preventDefault();
  const at = document.activeElement, step = e.shiftKey ? -1 : 1;
  let i = items.indexOf(at);
  if (i < 0) { // focus is on something Tab does not stop at, or outside: carry on from its place in the page
    const after = root.contains(at) ? items.findIndex((el) => at.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) : 0;
    i = step > 0 ? (after < 0 ? items.length : after) - 1 : (after < 0 ? items.length : after);
  }
  for (let n = 0; n < items.length; n++) { // a control that cannot take focus (invisible) is passed over
    i = (i + step + items.length) % items.length;
    items[i].focus();
    if (document.activeElement === items[i]) return;
  }
}
