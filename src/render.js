// render.js - Safe rendering helpers for model output.

/**
 * Replace the contents of `container` with a heading and a text block.
 * `text` is set through textContent, so markup in model output is shown as
 * plain text and never parsed as HTML.
 */
export function renderTextSection(container, title, text, tag = 'p') {
    if (!container) return;
    const doc = container.ownerDocument;
    while (container.firstChild) container.removeChild(container.firstChild);
    const heading = doc.createElement('h3');
    heading.textContent = title;
    const body = doc.createElement(tag);
    body.textContent = text == null ? '' : String(text);
    if (tag === 'p') body.style.whiteSpace = 'pre-wrap';
    container.appendChild(heading);
    container.appendChild(body);
}
