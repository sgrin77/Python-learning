export const LESSONS_2 = [
  {
    id: "keys", title: "Keyboard Controls", emoji: "🎮", showCanvas: true, keys: true,
    body: `
      <h2>🎮 Lesson 15: Keyboard Controls</h2>
      <p>Time for real games, where the player is in charge. There are two new tools:</p>
      <ul>
        <li><code>play(draw_frame)</code> runs your frame function over and over until you press Stop.</li>
        <li><code>key_down("left")</code> is <code>True</code> while that key is held. It knows <code>"left"</code>, <code>"right"</code>, <code>"up"</code>, <code>"down"</code>, <code>"space"</code> and letters like <code>"a"</code>.</li>
      </ul>
      <p>We keep the player in a <strong>dictionary</strong>: <code>player["x"]</code> is the value stored under the name <code>"x"</code>.</p>
      <p class="hint">💡 Use <code>if</code> for every key, not <code>elif</code>. Then two keys can work at once.</p>`,
    starter: `player = {"x": 200, "y": 150}

def draw_frame(t):
    if key_down("left"):
        player["x"] -= 5
    if key_down("right"):
        player["x"] += 5
    canvas.clear("black")
    canvas.rect(player["x"], player["y"], 30, 30, "lime")

play(draw_frame)`,
    challenge: "Make the player move faster while space is held.",
  },
  {
    id: "edges", title: "Stay on the Screen", emoji: "🧱", showCanvas: true, keys: true,
    body: `
      <h2>🧱 Lesson 16: Stay on the Screen</h2>
      <p>Right now the player can walk off the screen forever. Check the position <em>after</em> moving, and push it back if it went too far.</p>
      <pre><code>if player["x"] &lt; 0:
    player["x"] = 0</code></pre>
      <p>The right side is trickier. A square is drawn from its <strong>left</strong> edge. The canvas is 400 wide, so a square that is 30 wide must stop at 400 - 30 = 370.</p>`,
    starter: `player = {"x": 200, "y": 150}

def draw_frame(t):
    if key_down("left"):
        player["x"] -= 8
    if key_down("right"):
        player["x"] += 8
    if player["x"] < 0:
        player["x"] = 0
    # Nothing stops the right side yet. Try it!
    canvas.clear("black")
    canvas.rect(player["x"], player["y"], 30, 30, "lime")

play(draw_frame)`,
    challenge: "Instead of stopping, make the player come out on the other side.",
  },
  {
    id: "collide", title: "Collect the Coins", emoji: "🪙", showCanvas: true, keys: true,
    body: `
      <h2>🪙 Lesson 17: Collect the Coins</h2>
      <p>Games need to know when two things touch. Look at how far apart they are:</p>
      <ul>
        <li><code>abs(n)</code> removes a minus sign, so <code>abs(-12)</code> is 12. Distance is never negative.</li>
        <li><code>and</code> means <strong>both</strong> must be true. Close sideways isn't enough; they must be close up and down too.</li>
      </ul>
      <p>When the player touches the coin, the score goes up and the coin jumps somewhere random.</p>`,
    starter: `import random

player = {"x": 200, "y": 150}
coin = {"x": 80, "y": 80}
game = {"score": 0}

def draw_frame(t):
    if key_down("left"):
        player["x"] -= 5
    if key_down("right"):
        player["x"] += 5
    if key_down("up"):
        player["y"] -= 5
    if key_down("down"):
        player["y"] += 5

    if abs(player["x"] - coin["x"]) < 25 and abs(player["y"] - coin["y"]) < 25:
        game["score"] += 1
        coin["x"] = random.randint(20, 380)
        coin["y"] = random.randint(20, 280)

    canvas.clear("black")
    canvas.circle(coin["x"], coin["y"], 10, "gold")
    canvas.circle(player["x"], player["y"], 15, "lime")
    canvas.text(f"Score: {game['score']}", 10, 10, "white", 18)

play(draw_frame)`,
    challenge: "Add a red enemy. If the player touches it, call stop_game().",
  },
  {
    id: "paddle", title: "Game: Pong", emoji: "🏓", showCanvas: true, keys: true,
    body: `
      <h2>🏓 Lesson 18: Pong</h2>
      <p>A whole game! Move the paddle with the arrow keys and keep the ball alive.</p>
      <p>Read it in three parts: <strong>move</strong> things, <strong>check</strong> what they hit, <strong>draw</strong> everything. Almost every game works this way.</p>
      <p><code>stop_game()</code> ends the game after this frame.</p>`,
    starter: `ball = {"x": 200, "y": 50, "vx": 4, "vy": 4}
paddle = {"x": 160}
game = {"score": 0}

def draw_frame(t):
    # move
    if key_down("left"):
        paddle["x"] -= 7
    if key_down("right"):
        paddle["x"] += 7
    ball["x"] += ball["vx"]
    ball["y"] += ball["vy"]

    # check
    if ball["x"] < 10 or ball["x"] > 390:
        ball["vx"] = -ball["vx"]
    if ball["y"] < 10:
        ball["vy"] = -ball["vy"]
    over_paddle = ball["x"] > paddle["x"] and ball["x"] < paddle["x"] + 80
    if ball["y"] > 270 and ball["vy"] > 0 and over_paddle:
        ball["vy"] = -ball["vy"]
        game["score"] += 1

    # draw
    canvas.clear("midnightblue")
    canvas.rect(paddle["x"], 280, 80, 10, "white")
    canvas.circle(ball["x"], ball["y"], 10, "lime")
    canvas.text(f"Score: {game['score']}", 10, 10, "white", 18)
    if ball["y"] > 310:
        canvas.text("Game over!", 130, 130, "white", 28)
        stop_game()

play(draw_frame)`,
    challenge: "Make the ball a little faster every time it hits the paddle.",
  },
  {
    id: "body", title: "A Snake Made of Lists", emoji: "🐍", showCanvas: true,
    body: `
      <h2>🐍 Lesson 19: A Snake Made of Lists</h2>
      <p>A snake is a list of squares. Each square is a small list too: <code>[x, y]</code>.</p>
      <p>To move it, add a new head at the front and remove the last piece of the tail:</p>
      <ul>
        <li><code>body[0]</code> is the head. <code>body[0][0]</code> is the head's x.</li>
        <li><code>body.insert(0, item)</code> adds an item at the front.</li>
        <li><code>body.pop()</code> removes the last item.</li>
      </ul>
      <p>To <em>grow</em>, add the new head but keep the tail. That's the whole trick.</p>`,
    starter: `body = [[5, 7], [4, 7], [3, 7]]

def draw_frame(t):
    head = body[0]
    body.insert(0, [head[0] + 1, head[1]])   # one step right
    body.pop()
    canvas.clear("black")
    for part in body:
        canvas.rect(part[0] * 20, part[1] * 20, 18, 18, "lime")

animate(draw_frame, frames=12, fps=4)`,
    challenge: "Make the snake go down instead of right.",
  },
  {
    id: "snake", title: "Game: Snake", emoji: "🍎", showCanvas: true, keys: true,
    body: `
      <h2>🍎 Lesson 20: Snake</h2>
      <p>The full game. New ideas to spot:</p>
      <ul>
        <li><code>body[1:]</code> means everything <em>except</em> the first item: the snake without its head.</li>
        <li><code>head in body[1:]</code> is <code>True</code> if the snake bit itself.</li>
        <li><code>if t % 5 != 0: return</code> skips 4 frames out of every 5, so the snake isn't too fast. <code>%</code> gives the remainder after dividing.</li>
      </ul>`,
    starter: `import random

body = [[5, 7], [4, 7], [3, 7]]
game = {"dx": 1, "dy": 0}
food = [12, 7]

def draw_frame(t):
    if key_down("left") and game["dx"] == 0:
        game["dx"], game["dy"] = -1, 0
    if key_down("right") and game["dx"] == 0:
        game["dx"], game["dy"] = 1, 0
    if key_down("up") and game["dy"] == 0:
        game["dx"], game["dy"] = 0, -1
    if key_down("down") and game["dy"] == 0:
        game["dx"], game["dy"] = 0, 1
    if t % 5 != 0:
        return

    head = [body[0][0] + game["dx"], body[0][1] + game["dy"]]
    body.insert(0, head)
    if head == food:
        food[0] = random.randint(0, 19)
        food[1] = random.randint(0, 14)
    else:
        body.pop()

    canvas.clear("black")
    canvas.rect(food[0] * 20, food[1] * 20, 18, 18, "red")
    for part in body:
        canvas.rect(part[0] * 20, part[1] * 20, 18, 18, "lime")

    off_screen = head[0] < 0 or head[0] > 19 or head[1] < 0 or head[1] > 14
    if off_screen or head in body[1:]:
        canvas.text(f"Game over! Length: {len(body)}", 70, 130, "white", 24)
        stop_game()

play(draw_frame)`,
    challenge: "Add a second food in gold that makes the snake grow by 3.",
  },
  {
    id: "gravity", title: "Jumping and Gravity", emoji: "🦘", showCanvas: true, keys: true,
    body: `
      <h2>🦘 Lesson 21: Jumping and Gravity</h2>
      <p>Gravity is just a number added to the speed every frame:</p>
      <pre><code>player["vy"] += 1            # gravity pulls down
player["y"] += player["vy"]  # then move</code></pre>
      <p>A jump sets <code>vy</code> to a minus number, because up is smaller y. Gravity slows it, stops it, then brings it back down. That makes the curve you see in every platform game.</p>
      <p class="hint">💡 Only allow a jump when the player is on the ground, or they can fly.</p>`,
    starter: `player = {"x": 60, "y": 250, "vy": 0}

def draw_frame(t):
    if key_down("left"):
        player["x"] -= 5
    if key_down("right"):
        player["x"] += 5
    if key_down("space") and player["y"] == 250:
        player["vy"] = -15

    player["vy"] += 1
    player["y"] += player["vy"]
    if player["y"] > 250:
        player["y"] = 250
        player["vy"] = 0

    canvas.clear("skyblue")
    canvas.rect(0, 280, 400, 20, "green")
    canvas.rect(player["x"], player["y"], 30, 30, "tomato")

play(draw_frame)`,
    challenge: "Make it feel like the moon: change gravity and the jump.",
  },
  {
    id: "platforms", title: "Landing on Platforms", emoji: "🪜", showCanvas: true, keys: true,
    body: `
      <h2>🪜 Lesson 22: Landing on Platforms</h2>
      <p>Keep the platforms in a list of dictionaries and check each one with a loop. The player lands if <strong>all</strong> of these are true:</p>
      <ul>
        <li>They are falling: <code>vy</code> is 0 or more.</li>
        <li>They are over the platform: their right side is past its left edge, and their left side is before its right edge.</li>
        <li>Their feet (<code>y + 30</code>) are level with the top of the platform, or just below it.</li>
      </ul>
      <p>You can split a long condition over several lines by putting it in brackets.</p>`,
    starter: `player = {"x": 30, "y": 200, "vy": 0, "on_ground": False}
platforms = [
    {"x": 0, "y": 270, "w": 400},
    {"x": 120, "y": 200, "w": 90},
    {"x": 260, "y": 130, "w": 90},
]

def draw_frame(t):
    if key_down("left"):
        player["x"] -= 5
    if key_down("right"):
        player["x"] += 5
    if key_down("space") and player["on_ground"]:
        player["vy"] = -14

    player["vy"] += 1
    player["y"] += player["vy"]
    player["on_ground"] = False
    for p in platforms:
        feet = player["y"] + 30
        over = player["x"] + 30 > p["x"] and player["x"] < p["x"] + p["w"]
        if player["vy"] >= 0 and over and feet >= p["y"] and feet <= p["y"] + 20:
            player["y"] = p["y"] - 30
            player["vy"] = 0
            player["on_ground"] = True

    canvas.clear("skyblue")
    for p in platforms:
        canvas.rect(p["x"], p["y"], p["w"], 12, "saddlebrown")
    canvas.rect(player["x"], player["y"], 30, 30, "tomato")

play(draw_frame)`,
    challenge: "Add two more platforms and make a path to the top.",
  },
  {
    id: "platformer", title: "Game: Platformer", emoji: "🏃", showCanvas: true, keys: true,
    body: `
      <h2>🏃 Lesson 23: Your Own Platformer</h2>
      <p>Everything from this level in one game: keys, edges, collisions, lists, gravity and platforms.</p>
      <p>Look at how coins are collected. We build a <strong>new list</strong> of the coins that are left, and keep that. Removing things from a list while you loop over it causes strange bugs.</p>`,
    starter: `player = {"x": 30, "y": 200, "vy": 0, "on_ground": False}
platforms = [
    {"x": 0, "y": 270, "w": 400},
    {"x": 110, "y": 200, "w": 90},
    {"x": 250, "y": 130, "w": 100},
]
game = {"coins": [{"x": 150, "y": 180}, {"x": 300, "y": 110}, {"x": 370, "y": 250}]}

def draw_frame(t):
    if key_down("left"):
        player["x"] -= 5
    if key_down("right"):
        player["x"] += 5
    if player["x"] < 0:
        player["x"] = 0
    if player["x"] > 370:
        player["x"] = 370
    if key_down("space") and player["on_ground"]:
        player["vy"] = -14

    player["vy"] += 1
    player["y"] += player["vy"]
    player["on_ground"] = False
    for p in platforms:
        feet = player["y"] + 30
        over = player["x"] + 30 > p["x"] and player["x"] < p["x"] + p["w"]
        if player["vy"] >= 0 and over and feet >= p["y"] and feet <= p["y"] + 20:
            player["y"] = p["y"] - 30
            player["vy"] = 0
            player["on_ground"] = True

    left = []
    for coin in game["coins"]:
        near_x = abs(player["x"] + 15 - coin["x"]) < 25
        near_y = abs(player["y"] + 15 - coin["y"]) < 25
        if not (near_x and near_y):
            left.append(coin)
    game["coins"] = left

    canvas.clear("skyblue")
    for p in platforms:
        canvas.rect(p["x"], p["y"], p["w"], 12, "saddlebrown")
    for coin in game["coins"]:
        canvas.circle(coin["x"], coin["y"], 8, "gold")
    canvas.rect(player["x"], player["y"], 30, 30, "tomato")
    if len(game["coins"]) == 0:
        canvas.text("You win!", 140, 40, "black", 30)
        stop_game()

play(draw_frame)`,
    challenge: "Design your own level, then ask someone to beat it.",
  },
];
