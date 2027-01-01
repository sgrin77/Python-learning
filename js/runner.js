// Runs Lucas's Python in the browser with Pyodide.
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

builtins.input = _input
builtins.animate = _animate
builtins.canvas = _Canvas()

async def _run(source):
    _animations.clear()
    scope = {"__name__": "__main__"}
    try:
        code = compile(source, "code.py", "exec")
        _restart_clock()
        sys.settrace(_watch)
        try:
            exec(code, scope)
        finally:
            sys.settrace(None)
        for draw_frame, frames, fps in _animations:
            for t in range(frames):
                if _js.stopped():
                    return
                _restart_clock()
                sys.settrace(_watch)
                try:
                    draw_frame(t)
                finally:
                    sys.settrace(None)
                await asyncio.sleep(1 / max(1, fps))
    except StopProgram as stop:
        print(f"\\n🛑 {stop}")
    except SystemExit:
        pass
    except BaseException as err:
        tb = err.__traceback__
        while tb and tb.tb_frame.f_code.co_filename != "code.py":
            tb = tb.tb_next
        print("\\n❌ " + "".join(traceback.format_exception(type(err), err, tb)).rstrip())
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
    pyodide.runPython(SETUP);
    return pyodide.globals.get("_run");
  })().catch((err) => {
    loading = null;
    throw err;
  });
  return loading;
}

export async function run(code, { output, canvas }) {
  outputEl = output;
  ctx = canvas?.getContext("2d") ?? null;
  if (ctx) draw.clear(ctx, "white");
  output.textContent = "⏳ Getting Python ready…";
  let runPython;
  try {
    runPython = await ensureReady();
  } catch {
    output.textContent = "Python couldn't download. Check the internet connection, then press Run again.";
    return false;
  }
  output.textContent = "";
  lines = [];
  shownInPrompt = 0;
  stopRequested = false;
  await runPython(code);
  return true;
}

export const stop = () => (stopRequested = true);
