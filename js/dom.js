// Kleine Helfer zum Erzeugen von Elementen. Texte werden nie als HTML eingefügt.
function build(node, props, children) {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export const h = (tag, props, ...children) => build(document.createElement(tag), props, children);
export const svg = (tag, props, ...children) => build(document.createElementNS('http://www.w3.org/2000/svg', tag), props, children);

export const getKey = () => localStorage.getItem('intervals-key');

export function show(id, text, kind = '') {
  const node = document.getElementById(id);
  node.textContent = text;
  node.className = `message ${kind}`;
}

// Sperrt den Knopf, solange die Anfrage läuft, und zeigt Fehler verständlich an.
export async function run(button, messageId, action) {
  button.disabled = true;
  try {
    await action();
  } catch (e) {
    show(messageId, e.message, 'bad');
  } finally {
    button.disabled = false;
  }
}
