import { PASS_SCORE, TEST_SIZE, drawTest, isPass, shuffle } from "./tests.js";
import * as Runner from "./runner.js";

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const TOUCH_KEYS = [["left", "◀"], ["up", "▲"], ["down", "▼"], ["right", "▶"], ["space", "Space"]];

// On-screen keys, so games also work on a phone or tablet.
export function touchKeys() {
  return el(
    "div",
    { className: "touch-keys" },
    ...TOUCH_KEYS.map(([name, label]) => {
      const key = el("button", { type: "button", textContent: label });
      key.setAttribute("aria-label", name);
      key.onpointerdown = () => Runner.pressKey(name);
      key.onpointerup = key.onpointerleave = key.onpointercancel = () => Runner.releaseKey(name);
      key.oncontextmenu = (e) => e.preventDefault();
      return key;
    })
  );
}

// An editor with its own Try it button, output and, when the task draws, a canvas.
function codeBox(task, text, label) {
  const worlds = task.cases.map((c) => c.world).filter(Boolean);
  const draws = worlds.length > 0 || /canvas|draw_frame|circle/.test(task.q + task.starter);
  const editor = el("textarea", { className: "code-answer", value: text, rows: 9, spellcheck: false });
  editor.setAttribute("aria-label", label);
  editor.setAttribute("autocapitalize", "off");
  indentWithTab(editor);
  const output = el("pre", { className: "code-output", textContent: "Output shows here." });
  const canvas = el("canvas", { width: 400, height: 300, hidden: !draws });
  let world = 0;
  const pick = el("select", { hidden: worlds.length < 2 }, ...worlds.map((_, i) => el("option", { value: i, textContent: `Map ${i + 1}` })));
  pick.setAttribute("aria-label", "Which map to try");
  pick.onchange = () => (world = Number(pick.value));
  const tryIt = el("button", { type: "button", textContent: "▶ Try it" });
  let running = false;
  tryIt.onclick = async () => {
    if (running) return Runner.stop();
    running = true;
    tryIt.textContent = "■ Stop";
    await Runner.run(editor.value, { output, canvas: draws ? canvas : null, world: worlds[world] });
    running = false;
    tryIt.textContent = "▶ Try it";
  };
  const controls = el("div", { className: "code-controls" }, tryIt, pick);
  return {
    editor,
    controls,
    output,
    nodes: [editor, controls, output, canvas, ...(/key_down|is held|is down|arrow keys/.test(task.q) ? [touchKeys()] : [])],
  };
}

export function indentWithTab(editor) {
  editor.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return editor.blur();
    const at = editor.selectionStart;
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      editor.setRangeText("    ", at, editor.selectionEnd, "end");
    } else if (e.key === "Enter") {
      e.preventDefault();
      const line = editor.value.slice(0, at).split("\n").at(-1);
      const indent = line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? "    " : "");
      editor.setRangeText(`\n${indent}`, at, editor.selectionEnd, "end");
    } else return;
    editor.dispatchEvent(new Event("input"));
  });
}

// The code a child must get working to finish a lesson.
export function renderMission(root, { mission, text, done, onEdit, onPass }) {
  const box = codeBox(mission, text ?? mission.starter, "Your mission code");
  const message = el("p", { className: "mission-message", textContent: done ? "✓ Mission complete" : "" });
  message.setAttribute("role", "status");
  const check = el("button", { type: "button", className: "primary", textContent: "Check my mission" });
  const hint = el("button", { type: "button", textContent: `💡 Hint (${mission.hints.length})` });
  const hints = el("ol", { className: "hints" });
  box.editor.addEventListener("input", () => onEdit(box.editor.value));
  hint.onclick = () => {
    hints.append(el("li", { textContent: mission.hints[hints.children.length] }));
    const left = mission.hints.length - hints.children.length;
    hint.textContent = `💡 Hint (${left})`;
    hint.disabled = left === 0;
  };
  check.onclick = async () => {
    check.disabled = true;
    message.className = "mission-message";
    message.textContent = "Checking…";
    try {
      const problem = await Runner.grade(box.editor.value, mission);
      if (!check.isConnected) return;
      message.classList.add(problem ? "not-yet" : "passed");
      message.textContent = problem ? `Not yet. ${problem}` : "✓ Mission complete!";
      if (!problem) onPass();
    } catch {
      message.textContent = "Python couldn't download. Check the internet connection, then try again.";
    } finally {
      check.disabled = false;
    }
  };
  box.controls.append(check, hint);
  root.replaceChildren(
    el("h2", { textContent: "🎯 Your mission" }),
    el("p", { className: "task", textContent: mission.q }),
    box.editor,
    box.controls,
    message,
    hints,
    ...box.nodes.slice(2)
  );
}

// Shows one test inside `root`. Calls onDone({ score, total }) once it is graded.
export function renderTest(root, { unit, plan, placing, lessons, lastKeys, onStart, onDone, onOpen }) {
  Runner.ensureReady().catch(() => {});
  const title = (id) => lessons.find((l) => l.id === id)?.title ?? id;

  function intro() {
    const start = el("button", { className: "primary", textContent: "Start the test" });
    start.onclick = ask;
    root.replaceChildren(
      el("h2", { textContent: placing ? `Placement: ${unit.title}` : unit.title }),
      placing
        ? el("p", { textContent: "This finds the right place for you to start. Pass a section and you skip its lessons. The first section you miss is where you begin, and that's completely fine." })
        : el("p", { textContent: "Show what you know to unlock the next lessons. You can try as many times as you need, and the questions change." }),
      el("p", { textContent: `${TEST_SIZE} questions. You need ${PASS_SCORE} right to pass. The last ones ask you to write code.` }),
      el("p", { textContent: `Covers: ${unit.lessons.map(title).join(", ")}` }),
      start
    );
  }

  function ask() {
    const items = drawTest(unit, plan, lastKeys);
    lastKeys = items.map((i) => i.key);
    onStart(lastKeys);
    const form = el("form", { className: "quiz" });
    const cards = items.map((item, i) => (item.kind === "q" ? choiceCard(item, i) : codeCard(item, i)));
    const message = el("p", { className: "form-message" });
    message.setAttribute("role", "status");
    const submit = el("button", { className: "primary", textContent: "Check my answers" });
    form.append(...cards.map((c) => c.node), submit, message);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const missing = cards.findIndex((c) => !c.answered());
      if (missing !== -1) {
        message.textContent = `Question ${missing + 1} still needs an answer.`;
        cards[missing].node.scrollIntoView({ block: "center" });
        return;
      }
      submit.disabled = true;
      message.textContent = "Checking…";
      const right = [];
      try {
        for (const card of cards) right.push(await card.grade());
      } catch {
        submit.disabled = false;
        message.textContent = "Python couldn't download. Check the internet connection, then try again. Nothing was scored.";
        return;
      }
      if (form.isConnected) results(items, right);
    };
    root.replaceChildren(el("h2", { textContent: unit.title }), form);
    root.scrollIntoView();
  }

  function choiceCard(item, i) {
    const name = `q${i}`;
    const options = shuffle([item.a, ...item.x]).map((text) => {
      const input = el("input", { type: "radio", name, value: text });
      return el("label", { className: "choice" }, input, el("span", { textContent: text }));
    });
    const node = el(
      "fieldset",
      {},
      el("legend", { textContent: `${i + 1}. ${item.q ?? "What does this print?"}` }),
      ...(item.code ? [el("pre", { textContent: item.code })] : []),
      ...options
    );
    const chosen = () => node.querySelector("input:checked")?.value;
    return { node, answered: () => chosen() !== undefined, grade: async () => chosen() === item.a };
  }

  function codeCard(item, i) {
    const box = codeBox(item, item.starter, `Your code for question ${i + 1}`);
    const node = el(
      "fieldset",
      {},
      el("legend", { textContent: `${i + 1}. Write the code` }),
      el("p", { className: "task", textContent: item.q }),
      ...box.nodes
    );
    return {
      node,
      answered: () => box.editor.value.trim() !== item.starter.trim(),
      grade: async () => (await Runner.grade(box.editor.value, item)) === "",
    };
  }

  function results(items, right) {
    const result = { score: right.filter(Boolean).length, total: items.length };
    const pass = isPass(result);
    const next = onDone(result);
    const review = [...new Set(items.filter((_, i) => !right[i]).map((i) => i.l))];
    const nodes = [
      el("h2", { textContent: pass ? "🎉 You passed!" : placing ? "📍 Found your starting point" : "Almost there" }),
      el("p", { className: "big-stat", textContent: `${result.score} / ${result.total}` }),
    ];
    if (pass) {
      nodes.push(el("p", { textContent: next.message }));
    } else {
      nodes.push(
        el("p", {
          textContent: placing
            ? "You'll start with the lessons in this section, then take its test again."
            : `You need ${PASS_SCORE} to pass. Look over these lessons, then try again with different questions:`,
        })
      );
      if (!placing) {
        for (const id of review) {
          const open = el("button", { type: "button", textContent: title(id) });
          open.onclick = () => onOpen(id);
          nodes.push(open, " ");
        }
      }
    }
    const go = el("button", { className: "primary", textContent: pass || placing ? "Keep going" : "Try again" });
    go.onclick = pass || placing ? () => onOpen(next.id) : ask;
    root.replaceChildren(...nodes, el("p", {}, go));
    root.scrollIntoView();
  }

  intro();
}
