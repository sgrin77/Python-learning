// Python shared by the runner and the automated tests: the robot and the code checker.
// Needs _watch and _restart_clock from whoever loads it.
export const GRADER = `
import contextlib, io, json, re, sys

class RobotCrash(Exception):
    pass

class _Robot:
    _WAYS = [(1, 0), (0, 1), (-1, 0), (0, -1)]

    def __init__(self, rows):
        self._rows = rows
        self._items = set()
        self._way = 0
        for y, row in enumerate(rows):
            for x, cell in enumerate(row):
                if cell == "S":
                    self._x, self._y = x, y
                elif cell == "G":
                    self._goal = (x, y)
                elif cell == "*":
                    self._items.add((x, y))
        self._steps = []
        self._record()

    def _record(self):
        self._steps.append((self._x, self._y, self._way, frozenset(self._items)))
        if len(self._steps) > 1000:
            raise RobotCrash("The robot's battery ran out after 1000 steps. Is there a loop that never ends?")

    def _wall(self, turn):
        dx, dy = self._WAYS[(self._way + turn) % 4]
        x, y = self._x + dx, self._y + dy
        inside = 0 <= y < len(self._rows) and 0 <= x < len(self._rows[y])
        return not inside or self._rows[y][x] == "#"

    def move(self):
        if self._wall(0):
            raise RobotCrash("The robot bumped into a wall.")
        dx, dy = self._WAYS[self._way]
        self._x += dx
        self._y += dy
        self._record()

    def turn_left(self):
        self._way = (self._way - 1) % 4
        self._record()

    def turn_right(self):
        self._way = (self._way + 1) % 4
        self._record()

    def wall_ahead(self):
        return self._wall(0)

    def wall_left(self):
        return self._wall(-1)

    def wall_right(self):
        return self._wall(1)

    def at_goal(self):
        return (self._x, self._y) == getattr(self, "_goal", None)

    def item_here(self):
        return (self._x, self._y) in self._items

    def pick_up(self):
        if not self.item_here():
            raise RobotCrash("There is nothing here to pick up.")
        self._items.remove((self._x, self._y))
        self._record()

class _Recorder:
    def __init__(self):
        self.frames = [[]]
    def __getattr__(self, name):
        return lambda *args, **named: self.frames[-1].append((name, *args, *named.values()))

class _Wrong(Exception):
    pass

def _clean(text):
    return [line.rstrip() for line in text.strip().split("\\n")]

def _grade_case(source, case):
    for old, new in case.get("swap", []):
        if old not in source:
            raise _Wrong("Keep the starting lines exactly as they were, and add your code after them.")
        source = source.replace(old, new, 1)
    typed = iter(case.get("inputs", []))
    canvas = _Recorder()
    now = {"t": 0, "stopped": False}

    def ask(msg=""):
        try:
            return next(typed)
        except StopIteration:
            raise _Wrong("Your code asked the player for more input than it should.") from None

    def loop(draw_frame, count):
        for t in range(count):
            now["t"] = t
            canvas.frames.append([])
            draw_frame(t)
            if now["stopped"]:
                break

    def key_down(name):
        return any(start <= now["t"] < end and key == name for start, end, key in case.get("keys", []))

    def shape(color, frame=-1):
        for call in canvas.frames[1:][frame]:
            if call[0] in ("rect", "circle") and call[-1] == color:
                return call[1:-1]
        raise AssertionError(f"no {color} shape")

    scope = {
        "__name__": "__main__",
        "input": ask,
        "canvas": canvas,
        "animate": lambda draw_frame, frames=60, fps=30: loop(draw_frame, frames),
        "play": lambda draw_frame, fps=30: loop(draw_frame, case.get("frames", 60)),
        "key_down": key_down,
        "stop_game": lambda: now.update(stopped=True),
    }
    if "world" in case:
        scope["robot"] = robot = _Robot(case["world"])
    out = io.StringIO()
    _restart_clock()
    sys.settrace(_watch)
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(source, "code.py", "exec"), scope)
            if "check" in case:
                try:
                    exec(case["check"], {
                        **scope,
                        "calls": [c for frame in canvas.frames for c in frame],
                        "frames": canvas.frames[1:],
                        "shape": shape,
                        "stopped": now["stopped"],
                    })
                except AssertionError:
                    raise _Wrong(case.get("hint", "It runs, but it doesn't do everything the mission asks yet. Read it again slowly.")) from None
    finally:
        sys.settrace(None)
    if "world" in case:
        if hasattr(robot, "_goal") and not robot.at_goal():
            raise _Wrong("The robot stopped before it reached the goal.")
        if robot._items:
            raise _Wrong(f"The robot left {len(robot._items)} item(s) behind.")
    if "output" in case and _clean(out.getvalue()) != _clean(case["output"]):
        when = f"When the player types {', '.join(case['inputs'])}:\\n" if case.get("inputs") else ""
        raise _Wrong(f"{when}Your code should print:\\n{case['output']}\\n\\nIt printed:\\n{out.getvalue().strip() or '(nothing)'}")

# Returns "" when every case passes, otherwise what went wrong.
def _grade(source, task_json):
    task = json.loads(task_json)
    bare = re.sub("#.*", "", source)
    if not re.search(task.get("must", ""), bare):
        return task.get("mustHint", "The mission asks you to use something you haven't used yet. Read it again.")
    lines = sum(1 for line in bare.split("\\n") if line.strip())
    if lines > task.get("maxLines", lines):
        return f"It can be shorter: use {task['maxLines']} lines or fewer. You have {lines}."
    try:
        for number, case in enumerate(task["cases"]):
            try:
                _grade_case(source, case)
            except (_Wrong, RobotCrash) as wrong:
                extra = "It works on the first try, but not on a different one. " if number else ""
                return f"{extra}{wrong}"
    except SyntaxError as err:
        return f"Python can't read line {err.lineno}: {err.msg}"
    except BaseException as err:
        tb = err.__traceback__
        line = None
        while tb:
            if tb.tb_frame.f_code.co_filename == "code.py":
                line = tb.tb_lineno
            tb = tb.tb_next
        where = f" on line {line}" if line else ""
        if not isinstance(err, Exception):
            return str(err) or "Your code stopped early."
        return f"Your code stopped with an error{where}: {err}" if str(err) else f"Your code stopped with an error{where}."
    return ""
`;
