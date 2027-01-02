// Model answers for the coding questions, in the same order as `tasks` in js/tests.js.
export const SOLUTIONS = {
  "test-1": [
    `player = "Mia"\nlevel = 4\nprint(f"{player} reached level {level}!")`,
    `health = 100\ndamage = 30\nhealth -= damage\nhealth -= damage\nprint(health)`,
    `coins = 3\ncoin_value = 50\nprint(coins * coin_value)`,
    `health = 60\npower = 10\nhealth += 25\nhealth -= 2 * power\nprint(f"Health: {health}")`,
  ],
  "test-2": [
    `name = input("Name? ")\nprint(f"Hello, {name}!")`,
    `score = int(input("Score? "))\nif score >= 50:\n    print("You win!")\nelse:\n    print("Try again")`,
    `for i in range(5):\n    print(f"Wave {i+1}")`,
    `n = int(input("Start? "))\nwhile n > 0:\n    print(n)\n    n -= 1\nprint("Blast off!")`,
  ],
  "test-3": [
    `def triple(n):\n    return n * 3\nprint(triple(2))`,
    `def status(health):\n    if health > 0:\n        return "alive"\n    else:\n        return "game over"`,
    `bag = ["rope", "lamp", "map"]\nbag.append("key")\nfor item in bag:\n    print(item)`,
    `def count_big(scores):\n    total = 0\n    for s in scores:\n        if s >= 100:\n            total += 1\n    return total`,
  ],
  "test-4": [
    `canvas.clear("black")\ncanvas.circle(200, 150, 30, "yellow")`,
    `def draw_frame(t):\n    canvas.clear("white")\n    canvas.circle(t * 4, 100, 10, "red")\n\nanimate(draw_frame, frames=20)`,
    `def bounce(x, vx):\n    if x < 10 or x > 390:\n        return -vx\n    return vx`,
    `def move(ball):\n    ball["x"] += ball["vx"]\n    if ball["x"] > 390:\n        ball["vx"] = -ball["vx"]`,
  ],
  "test-5": [
    `player = {"y": 150}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    if key_down("up"):\n        player["y"] -= 6\n    if key_down("down"):\n        player["y"] += 6\n    canvas.circle(200, player["y"], 10, "red")\n\nplay(draw_frame)`,
    `def keep_inside(x):\n    if x < 0:\n        return 0\n    if x > 360:\n        return 360\n    return x`,
    `def is_hit(x1, y1, x2, y2):\n    return abs(x1 - x2) < 15 and abs(y1 - y2) < 15`,
    `def wrap(x, width):\n    if x < 0:\n        return width\n    if x > width:\n        return 0\n    return x\n\ndef step(x, speed, width):\n    return wrap(x + speed, width)`,
  ],
  "test-6": [
    `def over_paddle(ball_x, paddle_x):\n    return ball_x >= paddle_x and ball_x <= paddle_x + 60`,
    `def step_right(body):\n    body.insert(0, [body[0][0] + 1, body[0][1]])\n    body.pop()`,
    `def bit_itself(body):\n    return body[0] in body[1:]`,
    `def safe_moves(body):\n    x, y = body[0]\n    out = []\n    for name, dx, dy in [("left", -1, 0), ("right", 1, 0), ("up", 0, -1), ("down", 0, 1)]:\n        nx = x + dx\n        ny = y + dy\n        if nx >= 0 and nx < 20 and ny >= 0 and ny < 15 and [nx, ny] not in body:\n            out.append(name)\n    return out`,
  ],
  "test-7": [
    `def fall(player):\n    player["vy"] += 1\n    player["y"] += player["vy"]\n    if player["y"] > 250:\n        player["y"] = 250\n        player["vy"] = 0`,
    `def is_over(player_x, platform):\n    return player_x + 30 > platform["x"] and player_x < platform["x"] + platform["w"]`,
    `def big_ones(numbers):\n    out = []\n    for n in numbers:\n        if n >= 10:\n            out.append(n)\n    return out`,
    `def highest_platform(x, platforms):\n    best = None\n    for p in platforms:\n        if x >= p["x"] and x <= p["x"] + p["w"]:\n            if best is None or p["y"] < best:\n                best = p["y"]\n    return best`,
  ],
  "test-8": [
    `robot.move()\nrobot.move()\nrobot.turn_right()\nrobot.move()\nrobot.move()\nrobot.turn_right()\nrobot.move()\nrobot.move()`,
    `for i in range(5):\n    robot.move()\n    robot.turn_right()\n    robot.move()\n    robot.turn_left()`,
    `while not robot.wall_ahead():\n    robot.move()\nrobot.turn_right()\nwhile not robot.wall_ahead():\n    robot.move()`,
    `while not robot.at_goal():\n    if not robot.wall_ahead():\n        robot.move()\n    elif not robot.wall_right():\n        robot.turn_right()\n    else:\n        robot.turn_left()`,
  ],
  "test-9": [
    `def collect_row():\n    while not robot.wall_ahead():\n        robot.move()\n        if robot.item_here():\n            robot.pick_up()\n\ncollect_row()`,
    `while not robot.at_goal():\n    if not robot.wall_right():\n        robot.turn_right()\n        robot.move()\n    elif not robot.wall_ahead():\n        robot.move()\n    else:\n        robot.turn_left()`,
    `def look():\n    if robot.item_here():\n        robot.pick_up()\n\ndef row():\n    while not robot.wall_ahead():\n        robot.move()\n        look()\n\nrow()\nrobot.turn_right()\nrobot.move()\nlook()\nrobot.turn_right()\nrow()`,
    `for side in range(4):\n    while not robot.wall_ahead():\n        robot.move()\n        if robot.item_here():\n            robot.pick_up()\n    robot.turn_right()`,
  ],
};

const sweep = `def look():
    if robot.item_here():
        robot.pick_up()

def clean_row():
    look()
    while not robot.wall_ahead():
        robot.move()
        look()
`;

export const MISSION_SOLUTIONS = {
  hello: `print("Level 1")\nprint("Ready?")\nprint("GO!")`,
  variables: `hero = "Robin"\nlives = 3\nprint(hero, lives)`,
  math: `score = 0\ncoin = 50\nboss = 200\nscore += 4 * coin\nscore += boss\nprint(score)`,
  strings: `name = "Ana"\nscore = 90\nprint(f"{name} wins with {score} points!")`,
  input: `a = int(input("A? "))\nb = int(input("B? "))\nprint(a + b)`,
  if: `health = int(input("Health? "))\nif health < 20:\n    print("Danger")\nelif health < 60:\n    print("Careful")\nelse:\n    print("Healthy")`,
  loops: `for i in range(10):\n    n = i + 1\n    print(f"7 x {n} = {7 * n}")`,
  lists: `enemies = ["Goblin", "Troll", "Bat"]\nfor enemy in enemies:\n    print(f"Defeat the {enemy}!")`,
  functions: `def take_damage(hp, amount):\n    left = hp - amount\n    if left < 0:\n        left = 0\n    return left`,
  guess: `secret = 7\nguesses = 0\nwon = False\nwhile guesses < 3:\n    guess = int(input("Guess? "))\n    guesses += 1\n    if guess == secret:\n        print("Correct!")\n        won = True\n        break\n    print("Nope")\nif won == False:\n    print("Game over!")`,
  adventure: `door = input("Open the door? ")\nif door == "no":\n    print("You walk away")\nelse:\n    key = input("Which key? ")\n    if key == "gold":\n        print("Treasure!")\n    else:\n        print("Trapped!")`,
  turtle: `canvas.clear("black")\ncanvas.circle(330, 60, 25, "white")\ncanvas.rect(0, 240, 400, 60, "darkgreen")`,
  animation: `def draw_frame(t):\n    canvas.clear("black")\n    canvas.circle(200, t * 3, 15, "deepskyblue")\n\nanimate(draw_frame, frames=100)`,
  pong: `ball = {"x": 200, "vx": 6}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    ball["x"] += ball["vx"]\n    if ball["x"] < 10 or ball["x"] > 390:\n        ball["vx"] = -ball["vx"]\n    canvas.circle(ball["x"], 150, 10, "lime")\n\nanimate(draw_frame, frames=200)`,
  keys: `player = {"x": 100, "y": 100}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    if key_down("left"):\n        player["x"] -= 4\n    if key_down("right"):\n        player["x"] += 4\n    if key_down("up"):\n        player["y"] -= 4\n    if key_down("down"):\n        player["y"] += 4\n    canvas.rect(player["x"], player["y"], 30, 30, "cyan")\n\nplay(draw_frame)`,
  edges: `player = {"x": 200}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    if key_down("left"):\n        player["x"] -= 10\n    if key_down("right"):\n        player["x"] += 10\n    if player["x"] < 0:\n        player["x"] = 0\n    if player["x"] > 370:\n        player["x"] = 370\n    canvas.rect(player["x"], 200, 30, 30, "yellow")\n\nplay(draw_frame)`,
  collide: `def touching(a, b):\n    return abs(a["x"] - b["x"]) < 20 and abs(a["y"] - b["y"]) < 20`,
  paddle: `def next_vy(ball, paddle_x):\n    if ball["vy"] > 0 and ball["y"] >= 270 and ball["x"] > paddle_x and ball["x"] < paddle_x + 80:\n        return -ball["vy"]\n    return ball["vy"]`,
  body: `def move_snake(body, dx, dy, ate):\n    body.insert(0, [body[0][0] + dx, body[0][1] + dy])\n    if not ate:\n        body.pop()`,
  snake: `def is_crash(body):\n    head = body[0]\n    off = head[0] < 0 or head[0] > 19 or head[1] < 0 or head[1] > 14\n    return off or head in body[1:]`,
  gravity: `player = {"y": 250, "vy": 0}\n\ndef draw_frame(t):\n    canvas.clear("black")\n    if key_down("space") and player["y"] == 250:\n        player["vy"] = -12\n    player["vy"] += 1\n    player["y"] += player["vy"]\n    if player["y"] > 250:\n        player["y"] = 250\n        player["vy"] = 0\n    canvas.rect(100, player["y"], 30, 30, "orange")\n\nplay(draw_frame)`,
  platforms: `def landed(player, platform):\n    feet = player["y"] + 30\n    return (player["vy"] >= 0 and player["x"] + 30 > platform["x"]\n        and player["x"] < platform["x"] + platform["w"]\n        and feet >= platform["y"] and feet <= platform["y"] + 15)`,
  platformer: `def collect(player, coins):\n    left = []\n    for coin in coins:\n        if not (abs(player["x"] - coin["x"]) < 20 and abs(player["y"] - coin["y"]) < 20):\n            left.append(coin)\n    return left`,
  robot: `robot.move()\nrobot.turn_right()\nrobot.move()\nrobot.move()\nrobot.turn_left()\nrobot.move()\nrobot.move()\nrobot.move()`,
  patterns: `for i in range(4):\n    robot.move()\n    robot.turn_right()\n    robot.move()\n    robot.turn_left()`,
  sensors: `for i in range(3):\n    while not robot.wall_ahead():\n        robot.move()\n    robot.turn_right()`,
  teach: `${sweep}\nclean_row()\nrobot.turn_right()\nclean_row()\nrobot.turn_left()\nclean_row()`,
  maze: `while not robot.at_goal():\n    if not robot.wall_left():\n        robot.turn_left()\n        robot.move()\n    elif not robot.wall_ahead():\n        robot.move()\n    else:\n        robot.turn_right()`,
  cleaner: `${sweep}\nwhile True:\n    clean_row()\n    robot.turn_right()\n    if robot.wall_ahead():\n        break\n    robot.move()\n    robot.turn_right()\n    clean_row()\n    robot.turn_left()\n    if robot.wall_ahead():\n        break\n    robot.move()\n    robot.turn_left()`,
};
