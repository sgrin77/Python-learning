import { GRADER } from "./grader.js";

// Runs the child's Python in the browser with Pyodide.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/";

const SETUP = `
import asyncio, builtins, sys, time, traceback
import game_bridge as _js

MAX_SECONDS = 5
MAX_LINES = 2000

class StopProgram(BaseException):
    pass

class _Canvas:
    def _draw(self, name, *args):
        _js.draw(name, *args)
    def clear(self, color="white"):
        self._draw("clear", color)
    def rect(self, x, y, w, h, color="black"):
        self._draw("rect", x, y, w, h, color)
    def circle(self, x, y, r, color="black"):
        self._draw("circle", x, y, r, color)
    def line(self, x1, y1, x2, y2, color="black", width=2):
        self._draw("line", x1, y1, x2, y2, color, width)
    def triangle(self, x1, y1, x2, y2, x3, y3, color="black"):
        self._draw("triangle", x1, y1, x2, y2, x3, y3, color)
    def text(self, txt, x, y, color="black", size=14):
        self._draw("text", str(txt), x, y, color, size)

_deadline = 0
_animations = []

def _restart_clock():
    global _deadline
    _deadline = time.monotonic() + MAX_SECONDS

def _watch(frame, event, arg):
    if frame.f_code.co_filename != "code.py":
        return None
    if time.monotonic() > _deadline:
        raise StopProgram(f"Your code ran for {MAX_SECONDS} seconds without stopping. Is there a loop that never ends?")
    if _js.line_count() > MAX_LINES:
        raise StopProgram(f"Your code printed more than {MAX_LINES} lines. Is there a loop that never ends?")
    return _watch

def _input(msg=""):
    value = _js.ask(str(msg))
    if value is None:
        raise StopProgram("You pressed Cancel, so the program stopped.")
    print(str(msg) + value)
    _restart_clock()
    return value

def _animate(draw_frame, frames=60, fps=30):
    _animations.append((draw_frame, frames, fps))

def _play(draw_frame, fps=30):
    _animations.append((draw_frame, None, fps))

_game_over = False

def _stop_game():
    global _game_over
    _game_over = True

builtins.input = _input
builtins.animate = _animate
builtins.play = _play
builtins.stop_game = _stop_game
builtins.key_down = lambda name: _js.key_down(str(name).lower())
builtins.canvas = _Canvas()

def _draw_world(robot, step):
    x, y, way, items = step
    rows = robot._rows
    size = min(400 // len(rows[0]), 300 // len(rows))
    half = size / 2
    canvas.clear("#0a0d20")
    for cy, row in enumerate(rows):
        for cx, cell in enumerate(row):
            left, top = cx * size, cy * size
            canvas.rect(left + 1, top + 1, size - 2, size - 2, "#4a4f86" if cell == "#" else "#1a1e3a")
            if cell == "G":
                canvas.rect(left + size * .2, top + size * .2, size * .6, size * .6, "#3ddc97")
            if (cx, cy) in items:
                canvas.circle(left + half, top + half, size * .18, "#ffd166")
    mx, my = x * size + half, y * size + half
    dx, dy = robot._WAYS[way]
    canvas.circle(mx, my, size * .38, "#00d4ff")
    a, b = size * .32, size * .2
    canvas.triangle(mx + dx * a, my + dy * a, mx - dy * b, my + dx * b, mx + dy * b, my - dx * b, "#0a0d20")

async def _show_robot(robot):
    delay = min(.25, 12 / len(robot._steps))
    for step in robot._steps:
        if _js.stopped():
            return
        _draw_world(robot, step)
        await asyncio.sleep(delay)

def _traced(call):
    _restart_clock()
    sys.settrace(_watch)
    try:
        call()
    finally:
        sys.settrace(None)

def _report(err):
    if isinstance(err, StopProgram):
        print(f"\\n🛑 {err}")
    elif isinstance(err, RobotCrash):
        print(f"\\n💥 {err}")
    elif not isinstance(err, SystemExit):
        tb = err.__traceback__
        while tb and tb.tb_frame.f_code.co_filename != "code.py":
            tb = tb.tb_next
        print("\\n❌ " + "".join(traceback.format_exception(type(err), err, tb)).rstrip())

async def _run(source, world_json):
    global _game_over
    _game_over = False
    _animations.clear()
    scope = {"__name__": "__main__"}
    robot = _Robot(json.loads(world_json)) if world_json else None
    if robot:
        scope["robot"] = robot
    problem = None
    try:
        code = compile(source, "code.py", "exec")
        _traced(lambda: exec(code, scope))
    except BaseException as err:
        problem = err
    if robot:
        await _show_robot(robot)
        if not problem and not _js.stopped() and robot.at_goal():
            print("🏁 The robot reached the goal!")
    if problem:
        return _report(problem)
    try:
        for draw_frame, frames, fps in _animations:
            t = 0
            while frames is None or t < frames:
                if _js.stopped() or _game_over:
                    return
                _traced(lambda: draw_frame(t))
                await asyncio.sleep(1 / max(1, fps))
                t += 1
    except BaseException as err:
        _report(err)
`;

const draw = {
  clear(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  },
  rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  },
  circle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },
  line(ctx, x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  },
  triangle(ctx, x1, y1, x2, y2, x3, y3, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.closePath();
    ctx.fill();
  },
  text(ctx, text, x, y, color, size) {
    ctx.fillStyle = color;
    ctx.font = `${size}px sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText(text, x, y);
  },
};

let loading = null;
let outputEl = null;
let ctx = null;
let lines = [];
let shownInPrompt = 0;
let stopRequested = false;
let playing = false;
let active = Promise.resolve();
const keys = new Set();

function print(text) {
  lines.push(text);
  outputEl.append(text + "\n");
  outputEl.scrollTop = outputEl.scrollHeight;
}

const bridge = {
  draw: (name, ...args) => {
    if (ctx) draw[name](ctx, ...args);
  },
  // The page can't repaint while a prompt is open, so show what was just printed inside it.
  ask: (message) => {
    const recent = lines.slice(shownInPrompt).slice(-12).join("\n");
    const answer = window.prompt(recent ? `${recent}\n\n${message}` : message);
    shownInPrompt = lines.length + 1;
    return answer ?? undefined;
  },
  line_count: () => lines.length,
  stopped: () => stopRequested,
  key_down: (name) => keys.has(name),
};

function addScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error("download failed"));
    };
    document.head.append(script);
  });
}

export function ensureReady() {
  loading ??= (async () => {
    await addScript(`${PYODIDE}pyodide.js`);
    const pyodide = await window.loadPyodide({
      indexURL: PYODIDE,
      stdout: print,
      stderr: print,
    });
    pyodide.registerJsModule("game_bridge", bridge);
    pyodide.runPython(GRADER + SETUP);
    return { run: pyodide.globals.get("_run"), grade: pyodide.globals.get("_grade") };
  })().catch((err) => {
    loading = null;
    throw err;
  });
  return loading;
}

// Starting a program stops the one before it, so two never share the canvas.
export async function run(code, { output, canvas, world }) {
  stopRequested = true;
  await active;
  const program = start(code, { output, canvas, world });
  active = program.catch(() => {});
  return program;
}

async function start(code, { output, canvas, world }) {
  outputEl = output;
  ctx = canvas?.getContext("2d") ?? null;
  if (ctx) draw.clear(ctx, "white");
  output.textContent = "⏳ Getting Python ready…";
  let python;
  try {
    python = await ensureReady();
  } catch {
    output.textContent = "Python couldn't download. Check the internet connection, then press Run again.";
    return false;
  }
  output.textContent = "";
  lines = [];
  shownInPrompt = 0;
  stopRequested = false;
  // Arrow keys and space belong to the game, not to the button that was just pressed.
  if (ctx) document.activeElement?.blur();
  playing = Boolean(ctx);
  try {
    await python.run(code, world ? JSON.stringify(world) : "");
  } finally {
    playing = false;
    keys.clear();
  }
  return true;
}

// Returns "" if the code passes every check, otherwise a message about what's wrong.
export async function grade(code, { cases, must, mustHint, maxLines }) {
  const python = await ensureReady();
  stopRequested = true;
  await active;
  lines = [];
  return python.grade(code, JSON.stringify({ cases, must, mustHint, maxLines }));
}

export const stop = () => (stopRequested = true);

const KEY_NAMES = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", " ": "space" };
const keyName = (key) => KEY_NAMES[key] ?? key.toLowerCase();

export const pressKey = (name) => keys.add(name);
export const releaseKey = (name) => keys.delete(name);

addEventListener("keydown", (e) => {
  if (!playing || e.target.matches("textarea, input") || e.ctrlKey || e.metaKey) return;
  if (e.key in KEY_NAMES) e.preventDefault();
  keys.add(keyName(e.key));
});
addEventListener("keyup", (e) => keys.delete(keyName(e.key)));
addEventListener("blur", () => keys.clear());
