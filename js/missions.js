// The code a child must write to finish each lesson. Checked by js/grader.js.
// Hints go from a nudge to nearly there, but never show the whole answer.
// Answers used by the automated tests live in test/solutions.js.

const LOOP = "\\b(for|while)\\b";
const USE_LOOP = "Use a loop for this one.";

export const MISSIONS = {
  hello: {
    q: "Write a countdown screen. Print these three lines, exactly as shown:\n\nLevel 1\nReady?\nGO!",
    starter: "",
    hints: ["You need three print commands, one for each line.", "Check capital letters and the ? and ! marks. Python is picky."],
    cases: [{ output: "Level 1\nReady?\nGO!" }],
  },
  variables: {
    q: "Make a variable called hero with the value \"Robin\" and one called lives with the value 3. Then, using both variables in one print, show:\n\nRobin 3",
    starter: "",
    hints: ["Text needs quotes. Numbers don't.", "print can show two things if you put a comma between them."],
    cases: [{ output: "Robin 3", check: `assert hero == "Robin" and lives == 3`, hint: "The output is right, but hero should be \"Robin\" and lives should be 3." }],
    must: "print\\(.*hero.*lives", mustHint: "Use the variables hero and lives inside your print.",
  },
  math: {
    q: "The player collects 4 coins and then beats the boss once. Add all those points to score, then print score. Keep the first three lines as they are.",
    starter: "score = 0\ncoin = 50\nboss = 200\n",
    hints: ["4 coins are worth 4 * coin.", "Use score += to add points. You can do it twice."],
    cases: [{ output: "400" }, { swap: [["coin = 50", "coin = 10"]], output: "240" }],
  },
  strings: {
    q: "Use an f-string to print exactly:\n\nAna wins with 90 points!\n\nKeep the first two lines as they are.",
    starter: `name = "Ana"\nscore = 90\n`,
    hints: ["Put an f before the first quote.", "Each variable goes inside { } in the middle of the text."],
    cases: [{ output: "Ana wins with 90 points!" }, { swap: [[`"Ana"`, `"Bo"`], ["score = 90", "score = 15"]], output: "Bo wins with 15 points!" }],
  },
  input: {
    q: "Ask the player for two numbers, one after the other. Then print only their sum.",
    starter: "",
    hints: ["input() gives you text. What turns text into a number?", "Save each answer in its own variable, then print the two added together."],
    cases: [{ inputs: ["3", "4"], output: "7" }, { inputs: ["10", "25"], output: "35" }],
  },
  if: {
    q: "Ask for the player's health as a number. Print Danger if it is less than 20, Careful if it is less than 60, and Healthy for anything else.",
    starter: `health = int(input("Health? "))\n`,
    hints: ["You need if, elif and else.", "Check the smallest number first. What happens with exactly 20?"],
    cases: [{ inputs: ["19"], output: "Danger" }, { inputs: ["20"], output: "Careful" }, { inputs: ["59"], output: "Careful" }, { inputs: ["60"], output: "Healthy" }],
  },
  loops: {
    q: "Use a loop to print the 7 times table, from 1 to 10. Each line looks like this:\n\n7 x 1 = 7\n7 x 2 = 14",
    starter: "",
    hints: ["range(10) counts from 0 to 9, but you want 1 to 10. What could you add?", "An f-string can do math inside { }."],
    must: LOOP, mustHint: USE_LOOP,
    cases: [{ output: Array.from({ length: 10 }, (_, i) => `7 x ${i + 1} = ${7 * (i + 1)}`).join("\n") }],
  },
  lists: {
    q: "Loop over the list and print a line for every enemy, like this:\n\nDefeat the Goblin!\n\nIt must work for any list. Keep the first line as it is.",
    starter: `enemies = ["Goblin", "Troll", "Bat"]\n`,
    hints: ["for enemy in enemies: gives you one name at a time.", "Print an f-string inside the loop."],
    must: LOOP, mustHint: USE_LOOP,
    cases: [{ output: "Defeat the Goblin!\nDefeat the Troll!\nDefeat the Bat!" }, { swap: [[`"Bat"`, `"Ghost", "Slime"`]], output: "Defeat the Goblin!\nDefeat the Troll!\nDefeat the Ghost!\nDefeat the Slime!" }],
  },
  functions: {
    q: "Write a function take_damage(hp, amount). It returns the health that's left, but never less than 0.",
    starter: "def take_damage(hp, amount):\n    ",
    hints: ["First work out hp - amount and save it.", "If the result is below 0, change it to 0 before you return it."],
    cases: [{ check: "assert take_damage(100, 30) == 70 and take_damage(20, 50) == 0 and take_damage(10, 10) == 0", hint: "Try take_damage(100, 30), which should be 70, and take_damage(20, 50), which should be 0." }],
  },
  guess: {
    q: "Give the player 3 guesses, asking with input each time.\n\nIf a guess is right, print Correct! and stop asking.\nFor every wrong guess, print Nope\nAfter 3 wrong guesses, also print Game over!\n\nKeep the first line as it is.",
    starter: "secret = 7\n",
    hints: ["Count the guesses in a variable and loop while it's less than 3.", "break leaves the loop early.", "How can you tell at the end whether they won? A variable like won = False can help."],
    must: LOOP, mustHint: USE_LOOP,
    cases: [{ inputs: ["7"], output: "Correct!" }, { inputs: ["1", "7"], output: "Nope\nCorrect!" }, { inputs: ["1", "2", "3"], output: "Nope\nNope\nNope\nGame over!" }, { inputs: ["1", "2", "7"], output: "Nope\nNope\nCorrect!" }, { swap: [["secret = 7", "secret = 4"]], inputs: ["4"], output: "Correct!" }],
  },
  adventure: {
    q: "Write a story with two choices.\n\nAsk whether to open the door. If the answer is no, print You walk away\nIf it is yes, ask which key to use. For gold, print Treasure!  For any other key, print Trapped!",
    starter: "",
    hints: ["The second question should only be asked if the door is opened.", "Put the second input and its if/else inside the first if, with more indentation."],
    cases: [{ inputs: ["no"], output: "You walk away" }, { inputs: ["yes", "gold"], output: "Treasure!" }, { inputs: ["yes", "iron"], output: "Trapped!" }],
  },
  turtle: {
    q: "Draw a night scene:\n\n1. Clear the canvas to \"black\".\n2. A \"white\" moon: a circle at 330, 60 with radius 25.\n3. \"darkgreen\" ground: a rectangle at 0, 240 that is 400 wide and 60 high.",
    starter: "",
    hints: ["Clear first, or you'll wipe out your drawing.", "canvas.circle needs x, y, radius, color. canvas.rect needs x, y, width, height, color."],
    cases: [{ check: `assert calls[0] == ("clear", "black") and ("circle", 330, 60, 25, "white") in calls and ("rect", 0, 240, 400, 60, "darkgreen") in calls`, hint: "Check the numbers and color names for all three steps, and clear the canvas first." }],
  },
  animation: {
    q: "Make a \"deepskyblue\" ball with radius 15 fall from the top. In frame t it should be at x = 200, y = t * 3. Clear the canvas to \"black\" in every frame, and animate 100 frames.",
    starter: "def draw_frame(t):\n    \n",
    hints: ["Clear, then draw. Both go inside draw_frame.", "Don't forget the animate line at the end, with no spaces before it."],
    cases: [{ check: `assert len(frames) == 100 and all(frames[t][0] == ("clear", "black") and frames[t][-1] == ("circle", 200, t * 3, 15, "deepskyblue") for t in range(100))`, hint: "Check the position, size, color, clearing and the number of frames." }],
  },
  pong: {
    q: "Make a \"lime\" ball with radius 10 bounce between the left and right walls. It starts at x = 200, y = 150 and moves 6 sideways each frame. When x is less than 10 or more than 390, it turns around. Animate 200 frames.",
    starter: `ball = {"x": 200, "vx": 6}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    \n\nanimate(draw_frame, frames=200)\n`,
    hints: ["First move the ball: add ball[\"vx\"] to ball[\"x\"].", "To turn around, flip the sign of vx."],
    cases: [{ check: `xs = [shape("lime", t)[0] for t in range(200)]\nassert all(shape("lime", t)[1:] == (150, 10) for t in range(200))\nassert all(abs(b - a) == 6 for a, b in zip(xs, xs[1:])) and 0 <= min(xs) < 20 and 380 < max(xs) <= 400`, hint: "The ball should move 6 every frame, turn around at both walls, and stay at y = 150." }],
  },

  keys: {
    q: "Make a \"cyan\" square, 30 by 30, that starts at x = 100, y = 100. It moves 4 each frame in all four directions with the arrow keys. Use play.",
    starter: `player = {"x": 100, "y": 100}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    \n\nplay(draw_frame)\n`,
    hints: ["You need four ifs, one for each arrow key.", "Going up makes y smaller."],
    cases: [
      { keys: [[0, 10, "right"], [10, 20, "down"]], frames: 30, check: `assert shape("cyan") == (140, 140, 30, 30)`, hint: "I held right for 10 frames, then down for 10. The square should end at 140, 140." },
      { keys: [[0, 10, "left"], [0, 5, "up"]], frames: 30, check: `assert shape("cyan") == (60, 80, 30, 30)`, hint: "I held left and up together. The square should move both ways at once." },
      { frames: 10, check: `assert shape("cyan") == (100, 100, 30, 30)`, hint: "With no keys pressed, the square should stay still." },
    ],
  },
  edges: {
    q: "Make a \"yellow\" square, 30 by 30, that starts at x = 200, y = 200. It moves 10 each frame with left and right, and can't leave the screen on either side. Use play.",
    starter: `player = {"x": 200}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    \n\nplay(draw_frame)\n`,
    hints: ["Move first, then fix the position, then draw.", "The left edge of the square can go from 0 up to 400 - 30."],
    cases: [
      { keys: [[0, 60, "right"]], check: `assert shape("yellow", 2) == (230, 200, 30, 30) and shape("yellow") == (370, 200, 30, 30)`, hint: "Holding right should move the square 10 each frame and stop it at x = 370." },
      { keys: [[0, 60, "left"]], check: `assert shape("yellow") == (0, 200, 30, 30)`, hint: "Holding left should stop the square at x = 0." },
    ],
  },
  collide: {
    q: "Write touching(a, b). Both are dictionaries with \"x\" and \"y\". It returns True if they are less than 20 apart sideways AND less than 20 apart up and down. Otherwise it returns False.",
    starter: "def touching(a, b):\n    ",
    hints: ["abs(a[\"x\"] - b[\"x\"]) is how far apart they are sideways.", "Join the two checks with and."],
    cases: [{ check: `p = lambda x, y: {"x": x, "y": y}\nassert touching(p(50, 50), p(60, 40)) is True and touching(p(60, 40), p(50, 50)) is True and touching(p(50, 50), p(70, 50)) is False and touching(p(50, 50), p(55, 200)) is False and touching(p(0, 0), p(19, 19)) is True`, hint: "Try it with two far apart, two close, and two that are close sideways but far apart up and down." }],
  },
  paddle: {
    q: "Write next_vy(ball, paddle_x). It returns the ball's new up-and-down speed.\n\nIf the ball is moving down (vy more than 0), its y is 270 or more, and its x is between paddle_x and paddle_x + 80, return the opposite of its vy. Otherwise return its vy unchanged.",
    starter: "def next_vy(ball, paddle_x):\n    ",
    hints: ["Four things must all be true, so use and.", "The opposite of ball[\"vy\"] is -ball[\"vy\"]."],
    cases: [{ check: `b = lambda x, y, vy: {"x": x, "y": y, "vy": vy}\nassert next_vy(b(150, 275, 4), 120) == -4 and next_vy(b(150, 100, 4), 120) == 4 and next_vy(b(50, 275, 4), 120) == 4 and next_vy(b(250, 275, 4), 120) == 4 and next_vy(b(150, 275, -4), 120) == -4`, hint: "Think about a ball that misses on the left, misses on the right, is too high, or is already going up." }],
  },
  body: {
    q: "Write move_snake(body, dx, dy, ate). It adds a new head, which is the old head moved by dx and dy. If ate is False, it also removes the last piece. If ate is True, the snake keeps its tail and grows.",
    starter: "def move_snake(body, dx, dy, ate):\n    ",
    hints: ["The new head is [body[0][0] + dx, body[0][1] + dy].", "Use insert for the head, and pop only when ate is False."],
    cases: [{ check: `s = [[5, 5], [4, 5]]\nmove_snake(s, 1, 0, False)\nassert s == [[6, 5], [5, 5]]\nmove_snake(s, 0, -1, True)\nassert s == [[6, 4], [6, 5], [5, 5]]`, hint: "A snake [[5, 5], [4, 5]] moving right should become [[6, 5], [5, 5]]." }],
  },
  snake: {
    q: "Write is_crash(body). It returns True if the head is off the screen or is touching another part of the snake. Otherwise it returns False.\n\nThe screen is 20 squares wide (0 to 19) and 15 high (0 to 14).",
    starter: "def is_crash(body):\n    ",
    hints: ["Start with head = body[0].", "There are five ways to crash: four edges and the snake's own body.", "body[1:] is the snake without its head."],
    cases: [{ check: `assert is_crash([[20, 5], [19, 5]]) is True and is_crash([[-1, 5]]) is True and is_crash([[3, 15]]) is True and is_crash([[3, -1]]) is True and is_crash([[5, 5], [6, 5], [5, 5]]) is True and is_crash([[19, 14], [18, 14]]) is False and is_crash([[0, 0], [1, 0]]) is False`, hint: "Check all four edges, the corners (0, 0 and 19, 14 are safe), and a snake biting itself." }],
  },
  gravity: {
    q: "Make an \"orange\" player, 30 by 30, at x = 100, standing at y = 250.\n\nWhen space is down and the player is on the ground (y is 250), set vy to -12. Every frame add 1 to vy, then add vy to y. The player can't go below 250; when they land, vy goes back to 0. Use play.",
    starter: `player = {"y": 250, "vy": 0}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    \n\nplay(draw_frame)\n`,
    hints: ["Do it in this order: jump, gravity, move, land, draw.", "If y is more than 250, set y to 250 and vy to 0."],
    cases: [
      { frames: 20, check: `assert shape("orange") == (100, 250, 30, 30)`, hint: "With no keys pressed, the player should stand still at y = 250." },
      { keys: [[5, 7, "space"]], check: `ys = [shape("orange", t)[1] for t in range(60)]\nassert min(ys) == 184 and ys[-1] == 250 and max(ys) == 250`, hint: "After one jump the player should rise to y = 184, then land back at 250." },
      { keys: [[0, 60, "space"]], check: `assert min(shape("orange", t)[1] for t in range(60)) == 184`, hint: "Holding space shouldn't make the player fly. Only jump from the ground." },
    ],
  },
  platforms: {
    q: "Write landed(player, platform). It returns True only if all of these are true:\n\n1. The player's vy is 0 or more.\n2. The player's x + 30 is more than the platform's x.\n3. The player's x is less than the platform's x + w.\n4. The player's feet (y + 30) are from the platform's y to its y + 15, including both ends.",
    starter: "def landed(player, platform):\n    ",
    hints: ["Make a variable feet first, so the line is easier to read.", "Join the checks with and, or use one if for each that returns False."],
    cases: [{ check: `p = {"x": 100, "y": 200, "w": 80}\nq = lambda x, y, vy: {"x": x, "y": y, "vy": vy}\nassert landed(q(120, 170, 5), p) is True and landed(q(120, 185, 0), p) is True and landed(q(120, 186, 5), p) is False and landed(q(120, 160, 5), p) is False and landed(q(120, 175, -5), p) is False and landed(q(70, 175, 5), p) is False and landed(q(180, 175, 5), p) is False and landed(q(71, 175, 5), p) is True`, hint: "One of the four checks isn't right yet. Test them one at a time by printing landed(...) for a player you make up." }],
  },
  platformer: {
    q: "Write collect(player, coins). It returns a NEW list with only the coins the player isn't touching. Touching means both x and y are less than 20 apart. Don't change the old list.",
    starter: "def collect(player, coins):\n    ",
    hints: ["Start with an empty list: left = [].", "Loop over the coins and append each one you want to keep.", "You keep a coin if it is NOT close in both directions."],
    cases: [{ check: `c = lambda x, y: {"x": x, "y": y}\nold = [c(10, 10), c(100, 100), c(10, 200)]\nassert collect(c(15, 5), old) == [c(100, 100), c(10, 200)] and len(old) == 3 and collect(c(300, 300), old) == old and collect(c(0, 0), []) == [] and collect(c(30, 10), old) == old`, hint: "A coin that's close sideways but far away up and down should stay in the list." }],
  },

  robot: {
    q: "Drive the robot to the green square. Watch out for the walls!",
    starter: "robot.move()\n",
    hints: ["Plan the path with your finger first, and say each turn out loud.", "After turning right twice, the robot is facing back the way it came."],
    cases: [{ world: ["S.#..", "#.#.#", "#...G"] }],
  },
  patterns: {
    q: "Climb down the stairs to the green square. Use a loop, and no more than 5 lines of code.",
    starter: "",
    hints: ["Write one stair by hand: move, turn, move, turn back.", "How many stairs are there? That's your range."],
    must: LOOP, mustHint: USE_LOOP, maxLines: 5,
    cases: [{ world: ["S.###", "#..##", "##..#", "###..", "####G"] }],
  },
  sensors: {
    q: "Reach the green square in every hallway. The checker uses hallways of different lengths, so counting steps won't work. Use the sensors!",
    starter: "",
    hints: ["Go until there's a wall ahead. Then which way?", "The hallway always turns right, and then right again."],
    must: "wall_|at_goal", mustHint: "Use the robot's sensors.",
    cases: [{ world: ["S...", "###.", "G..."] }, { world: ["S......", "######.", "######.", "######.", "##G...."] }, { world: ["S.", "#.", "#.", "G."] }],
  },
  teach: {
    q: "Collect every part and finish on the green square. The parts are in a different place each time, so check every square. Write at least one function of your own.",
    starter: "",
    hints: ["Write a function that moves until there's a wall, checking each square for a part.", "Only pick up when robot.item_here() is True.", "The path is: along, turn right, down, turn left, along."],
    must: "\\bdef\\b", mustHint: "Teach the robot with a function of your own, using def.",
    cases: [{ world: ["S.*..##", "####*##", "####.*G"] }, { world: ["S*.*...##", "######.##", "######*##", "######..G"] }, { world: ["S..####", "##*####", "##.####", "##.*.*G"] }],
  },
  maze: {
    q: "Solve these mazes with your LEFT hand on the wall. The same code has to work in every maze.",
    starter: "while not robot.at_goal():\n    ",
    hints: ["It's the right-hand rule in a mirror. Swap every left and right.", "Check the left side first, then ahead, then turn."],
    must: "wall_left", mustHint: "Use robot.wall_left() for this one.",
    cases: [
      { world: ["S.#...", "#.#.#.", "#...#.", "###.#G"] },
      { world: ["S....", ".###.", "...#.", "##.#.", "G..#."] },
      { world: ["S#...#G", ".#.#.#.", "...#...", ".###.##", ".....##"] },
    ],
  },
  cleaner: {
    q: "Clean the whole room: pick up every part. The rooms are different sizes, so your code has to work it out with sensors.",
    starter: "def clean_row():\n    ",
    hints: ["Use the clean_row function from the example.", "After a row, turn right and check wall_ahead(). If it's True, you're finished, so break.", "Going back, the turns are to the left. Write both halves inside one while True loop."],
    must: "wall_", mustHint: "Use the robot's sensors.",
    cases: [{ world: ["S.*", "*.*", ".*."] }, { world: ["S..*.", ".*...", "....*", "*...*"] }, { world: ["S*...*"] }, { world: ["S.", "**", "..", ".*", "*."] }],
  },
};
