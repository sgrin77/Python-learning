const LAB = ["S...", "....", "...G"];

export const LESSONS_3 = [
  {
    id: "robot", title: "Meet Your Robot", emoji: "🤖", showCanvas: true, world: LAB,
    body: `
      <h2>🤖 Lesson 24: Meet Your Robot</h2>
      <p>The blue robot does exactly what your code says, one step at a time. Get it to the green square.</p>
      <ul>
        <li><code>robot.move()</code> goes one square forward.</li>
        <li><code>robot.turn_left()</code> and <code>robot.turn_right()</code> turn on the spot.</li>
      </ul>
      <p>The robot starts facing right. The dark arrow shows which way it's facing.</p>
      <p class="hint">💡 Left and right are the <em>robot's</em> left and right, not yours. Pretend you're standing in its place.</p>`,
    starter: `robot.move()
robot.move()
robot.turn_right()
robot.move()
# Not at the green square yet. What's missing?`,
    challenge: "Find a different path to the green square.",
  },
  {
    id: "patterns", title: "Robot Patterns", emoji: "🔁", showCanvas: true, world: ["S.....", "......", "......", ".....G"],
    body: `
      <h2>🔁 Lesson 25: Robot Patterns</h2>
      <p>Real robots do the same movement thousands of times. Nobody types it out thousands of times: they find the <strong>pattern</strong> and use a loop.</p>
      <p>Write the steps for one piece by hand, check it works, then ask: what repeats, and how many times?</p>`,
    starter: `for i in range(5):
    robot.move()
robot.turn_right()
for i in range(3):
    robot.move()`,
    challenge: "Drive the robot all the way around the outside edge and back to the start.",
  },
  {
    id: "sensors", title: "Robot Sensors", emoji: "📡", showCanvas: true, world: ["S.....#G", "#####.#.", "#####...", "########"],
    body: `
      <h2>📡 Lesson 26: Robot Sensors</h2>
      <p>In the real world you don't know how far away the wall is. Robots use <strong>sensors</strong> to find out:</p>
      <ul>
        <li><code>robot.wall_ahead()</code>, <code>robot.wall_left()</code>, <code>robot.wall_right()</code></li>
        <li><code>robot.at_goal()</code> is <code>True</code> on the green square.</li>
      </ul>
      <p>Each one answers <code>True</code> or <code>False</code>, so they fit straight into <code>if</code> and <code>while</code>. <code>not</code> flips the answer:</p>
      <pre><code>while not robot.wall_ahead():
    robot.move()</code></pre>
      <p>That works for a hallway of <em>any</em> length.</p>`,
    starter: `while not robot.wall_ahead():
    robot.move()
robot.turn_right()
while not robot.wall_ahead():
    robot.move()
robot.turn_left()
# Keep going until the robot reaches the goal`,
    challenge: "Print how many steps the robot took.",
  },
  {
    id: "teach", title: "Teach It New Tricks", emoji: "🧠", showCanvas: true, world: ["S..*..*.", "######..", "######*.", "G..*...."],
    body: `
      <h2>🧠 Lesson 27: Teach It New Tricks</h2>
      <p>The robot only knows a few commands. With functions, you can teach it bigger ones and give them good names.</p>
      <p>Yellow dots are parts to collect:</p>
      <ul>
        <li><code>robot.item_here()</code> is <code>True</code> if there's a part on this square.</li>
        <li><code>robot.pick_up()</code> picks it up. If nothing is there, the robot stops with an error, so check first.</li>
      </ul>`,
    starter: `def turn_around():
    robot.turn_right()
    robot.turn_right()

def go_to_wall():
    while not robot.wall_ahead():
        robot.move()
        if robot.item_here():
            robot.pick_up()

go_to_wall()
robot.turn_right()
go_to_wall()
robot.turn_right()
go_to_wall()
# One part was left behind. Can you get it too?`,
    challenge: "Write a function side_step() that moves the robot one square to its right, still facing the same way.",
  },
  {
    id: "maze", title: "Solve Any Maze", emoji: "🌀", showCanvas: true, world: ["S#.....", ".#.###.", ".#.#G#.", ".#.#.#.", "...#..."],
    body: `
      <h2>🌀 Lesson 28: Solve Any Maze</h2>
      <p>Put your right hand on the wall and keep walking without letting go. In a maze whose walls are all connected, you <em>will</em> find the way out. Robots can use the same rule.</p>
      <p>At every step, until you're at the goal:</p>
      <ol>
        <li>Is there no wall on the right? Turn right and move.</li>
        <li>Otherwise, is the way ahead clear? Move.</li>
        <li>Otherwise, turn left.</li>
      </ol>
      <p>This is an <strong>algorithm</strong>: a set of steps that solves every problem of one kind, not just one maze.</p>`,
    starter: `while not robot.at_goal():
    if not robot.wall_right():
        robot.turn_right()
        robot.move()
    elif not robot.wall_ahead():
        robot.move()
    else:
        robot.turn_left()`,
    challenge: "Count the turns the robot makes and print the total at the end.",
  },
  {
    id: "cleaner", title: "Final Mission: Cleaning Robot", emoji: "🧹", showCanvas: true, world: ["S.*..", "*...*", "..*.."],
    body: `
      <h2>🧹 Lesson 29: Cleaning Robot</h2>
      <p>A robot vacuum has to cover a whole room without knowing its size. One way is to go back and forth, row by row, like mowing a lawn.</p>
      <p>Break the big job into small ones:</p>
      <ol>
        <li>Clean one row until there's a wall ahead.</li>
        <li>Turn towards the next row. If there's a wall, the room is finished.</li>
        <li>Otherwise move down one, turn again, and clean the next row the other way.</li>
      </ol>
      <p>The turns are to the right after one row and to the left after the next. This is the hardest mission in the course. Take your time.</p>`,
    starter: `def clean_row():
    if robot.item_here():
        robot.pick_up()
    while not robot.wall_ahead():
        robot.move()
        if robot.item_here():
            robot.pick_up()

clean_row()
robot.turn_right()
robot.move()
robot.turn_right()
clean_row()
# That's two rows. What about rooms with more?`,
    challenge: "Make the robot drive back to its starting corner when the room is clean.",
  },
];
