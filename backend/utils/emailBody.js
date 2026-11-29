import { htmlToText } from "html-to-text";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

const removeTemplateSignature = (body) =>
  body
    .replace(
      /\n(?:best regards|kind regards|regards|sincerely|warm regards|thanks|thank you),?\s*\r?\n\s*\[(?:your name|your full name|sender name)\]\s*$/i,
      "",
    )
    .replace(/^\s*\[(?:your name|your full name|sender name)\]\s*$/gim, "")
    .trim();

export const formatEmail = async (body) => {
  const parsedHtml = await marked.parse(removeTemplateSignature(body), {
    gfm: true,
    breaks: true,
  });

  const cleanHtml = sanitizeHtml(parsedHtml, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "a",
      "blockquote",
      "pre",
      "code",
      "hr",
      "del",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
    ],
    allowedAttributes: {
      a: ["href", "title"],
    },
    allowedSchemes: ["http", "https", "mailto"],
  });

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body style="margin:0;padding:30px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#27272a">
    <div style="max-width:650px;margin:0 auto;background:#ffffff;padding:32px;border-radius:10px;line-height:1.7">
      ${cleanHtml}
    </div>
  </body>
</html>`;

  return {
    html,
    text: htmlToText(html, { wordwrap: 80 }),
  };
};
