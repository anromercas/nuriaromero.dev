// Test helper (NRD-715, shared with NRD-708): which font Chrome really painted
// a text with, not the one the CSS declares. Node built-ins only.

// `send` is the raw CDP call of withChromePage. Select the element that holds
// the text (e.g. `.drawer-booking .booking-label`), not the link around it:
// on an element with only element children Chrome returns an empty list.
export async function paintedFonts(send, selector) {
  await send("DOM.enable");
  await send("CSS.enable");
  const { root } = await send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await send("DOM.querySelector", {
    nodeId: root.nodeId,
    selector,
  });
  if (!nodeId) throw new Error(`painted fonts: no node matches ${selector}`);
  const { fonts } = await send("CSS.getPlatformFontsForNode", { nodeId });
  const painted = (fonts ?? [])
    .filter((f) => f.glyphCount > 0)
    .map((f) => ({
      family: f.familyName,
      postScript: f.postScriptName,
      custom: f.isCustomFont,
      glyphs: f.glyphCount,
    }));
  if (!painted.length)
    throw new Error(`painted fonts: no glyphs painted in ${selector}`);
  return painted;
}

// The site font: the web font Onest, not a system font of the same name.
export const isSiteFont = (font) => font.custom && font.family === "Onest";

// For failure messages.
export const fontNames = (fonts) => fonts.map((f) => f.family).join(", ");
