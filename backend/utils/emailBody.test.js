import assert from "node:assert/strict";
import test from "node:test";
import { formatEmail } from "./emailBody.js";

test("converts Markdown into formatted HTML and clean plain text", async () => {
  const markdown = [
    "**What is Python?**",
    "- A **readable** programming language.",
    "- Used for data science and automation.",
    "",
    "Read the [official documentation](https://docs.python.org/3/).",
  ].join("\n");
  const { html, text } = await formatEmail(markdown);

  assert.match(html, /<strong>What is Python\?<\/strong>/);
  assert.match(html, /<strong>readable<\/strong>/);
  assert.match(html, /<ul>/);
  assert.match(
    html,
    /<a href="https:\/\/docs\.python\.org\/3\/">official documentation<\/a>/,
  );
  assert.match(text, /A readable programming language\./);
  assert.match(
    text,
    /official documentation \[https:\/\/docs\.python\.org\/3\/\]/,
  );
  assert.doesNotMatch(text, /\*\*|^- /m);
});

test("sanitizes unsafe HTML and removes unresolved name placeholders", async () => {
  const { html, text } = await formatEmail(
    "Hello <team> & welcome.\n\nBest regards,\n[Your Name]",
  );

  assert.doesNotMatch(html, /<team>|Your Name/);
  assert.doesNotMatch(text, /Your Name|Best regards/);
});

test("removes script content and unsafe link protocols", async () => {
  const { html } = await formatEmail(
    '<script>alert("bad")</script>\n\n[click](javascript:alert(1))',
  );

  assert.doesNotMatch(html, /<script>|alert\("bad"\)|javascript:/);
});
