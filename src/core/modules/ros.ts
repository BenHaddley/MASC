// Module 7, ROS 2 robotics. Lessons 87 to 96.
import type { CoreLesson } from '../lessons.ts'
const py = String.raw
/** A teaching version of the rclpy calls these lessons use, on simulated time. It is not ROS 2. */
const rosTeaching = py`"""A small teaching version of ROS 2, written for this course. It is not ROS 2.

Names and call shapes follow rclpy, the real Python library, so your code keeps its shape when you move it.
What is different here:
  Every node runs in one program on simulated time, so every run gives the same result.
  Messages arrive at once and are never lost, unless the lesson makes it so.
  Only a few message types exist. Depth stands for a type you would define in your own package.
On a real install these names come from rclpy, sensor_msgs, std_msgs and launch_ros, and nodes start with ros2 run.
"""
import copy
import heapq
from enum import Enum
from types import SimpleNamespace


# Times

class Duration:
    def __init__(self, nanoseconds=0):
        self.nanoseconds = nanoseconds


class Time:
    """A moment on the clock. rclpy.time.Time in the real library."""

    def __init__(self, seconds=0, nanoseconds=0):
        self.nanoseconds = round(seconds * 1e9) + nanoseconds

    def to_msg(self):
        return Stamp(sec=self.nanoseconds // 10**9, nanosec=self.nanoseconds % 10**9)

    @staticmethod
    def from_msg(stamp):
        return Time(nanoseconds=int(stamp.sec) * 10**9 + int(stamp.nanosec))

    def __sub__(self, other):
        return Duration(self.nanoseconds - other.nanoseconds)


# Messages. Each type has fixed fields, and a misspelt field is an error.

class Message:
    fields = {}

    def __init__(self, **given):
        for name, start in self.fields.items():
            object.__setattr__(self, name, start() if isinstance(start, type) else start)
        for name, value in given.items():
            setattr(self, name, value)

    def __setattr__(self, name, value):
        if name not in self.fields:
            raise AttributeError(f'{type(self).__name__} has no field called {name}')
        object.__setattr__(self, name, value)

    def __repr__(self):
        return type(self).__name__ + '(' + ', '.join(f'{n}={getattr(self, n)!r}' for n in self.fields) + ')'


class Stamp(Message):           # builtin_interfaces/Time
    fields = {'sec': 0, 'nanosec': 0}


class Header(Message):          # std_msgs/Header
    fields = {'stamp': Stamp, 'frame_id': ''}


class Float64(Message):         # std_msgs/Float64
    fields = {'data': 0.0}


class String(Message):          # std_msgs/String
    fields = {'data': ''}


class Temperature(Message):     # sensor_msgs/Temperature, in degrees Celsius
    fields = {'header': Header, 'temperature': 0.0, 'variance': 0.0}


class FluidPressure(Message):   # sensor_msgs/FluidPressure, in pascals
    fields = {'header': Header, 'fluid_pressure': 0.0, 'variance': 0.0}


class Depth(Message):           # your own type, in metres, positive down
    fields = {'header': Header, 'depth': 0.0}


def _part(name, **fields):
    return type(name, (Message,), {'fields': fields})


class TakeSnapshot:             # a service type: one request, one response
    Request = _part('TakeSnapshot.Request')
    Response = _part('TakeSnapshot.Response', temperature=0.0)


class SurveyLegs:               # a service type
    Request = _part('SurveyLegs.Request', legs=0)
    Response = _part('SurveyLegs.Response', legs_done=0)


class RunSurvey:                # an action type: goal, feedback and result
    Goal = _part('RunSurvey.Goal', legs=0)
    Feedback = _part('RunSurvey.Feedback', legs_done=0)
    Result = _part('RunSurvey.Result', legs_done=0)


# Quality of service

class ReliabilityPolicy(Enum):
    RELIABLE = 'reliable'
    BEST_EFFORT = 'best effort'


class DurabilityPolicy(Enum):
    VOLATILE = 'volatile'
    TRANSIENT_LOCAL = 'transient local'


class QoSProfile:
    def __init__(self, *, depth=10, reliability=ReliabilityPolicy.RELIABLE, durability=DurabilityPolicy.VOLATILE):
        self.depth = depth
        self.reliability = reliability
        self.durability = durability


def _clash(offered, asked):
    """The first policy on which a subscriber asks for more than the publisher offers, or None."""
    if asked.reliability is ReliabilityPolicy.RELIABLE and offered.reliability is not ReliabilityPolicy.RELIABLE:
        return 'reliability'
    if asked.durability is DurabilityPolicy.TRANSIENT_LOCAL and offered.durability is not DurabilityPolicy.TRANSIENT_LOCAL:
        return 'durability'
    return None


# The graph: every node, and everything waiting to happen

graph = SimpleNamespace()


def reset():
    """Starts again at time 0 with no nodes."""
    graph.now = 0            # nanoseconds
    graph.nodes = []
    graph.queue = []
    graph.count = 0
    graph.warnings = []
    graph.fault = None       # fault(topic, seconds) may return 'drop' or a delay in seconds
    graph.given = {}         # parameters from a launch file, for the next node


def _later(when, work):
    graph.count += 1
    heapq.heappush(graph.queue, (when, graph.count, work))


def now():
    """Simulated seconds."""
    return graph.now / 1e9


def spin_for(seconds):
    """Runs every node for a while. The real rclpy.spin(node) runs until you stop it."""
    end = graph.now + round(seconds * 1e9)
    while graph.queue and graph.queue[0][0] <= end:
        when, _, work = heapq.heappop(graph.queue)
        graph.now = max(graph.now, when)
        work()
    graph.now = max(graph.now, end)


def describe():
    """What each node publishes and subscribes to, as ros2 node info would list it."""
    return {n.get_name(): {'publishes': [p.topic for p in n.publishers], 'subscribes': [s.topic for s in n.subscriptions]} for n in graph.nodes}


def _full(topic):
    return topic if topic.startswith('/') else '/' + topic


def _profile(qos):
    return QoSProfile(depth=qos) if isinstance(qos, int) else qos


def _callable(callback):
    if not callable(callback):
        raise TypeError('the callback must be the name of a function, with no brackets after it')


class Publisher:
    def __init__(self, node, msg_type, topic, qos):
        self.node, self.msg_type, self.topic, self.qos = node, msg_type, _full(topic), _profile(qos)
        self.kept = []

    def publish(self, msg):
        if not isinstance(msg, self.msg_type):
            raise TypeError(f'{self.topic} carries {self.msg_type.__name__}, not {type(msg).__name__}')
        msg = copy.deepcopy(msg)
        self.kept = (self.kept + [msg])[-self.qos.depth:]
        for node in graph.nodes:
            for sub in node.subscriptions:
                if sub.topic == self.topic and _match(self, sub):
                    sub.send(msg)


class Subscription:
    def __init__(self, node, msg_type, topic, callback, qos):
        _callable(callback)
        self.node, self.msg_type, self.topic, self.callback, self.qos = node, msg_type, _full(topic), callback, _profile(qos)

    def send(self, msg):
        what = graph.fault(self.topic, now()) if graph.fault else None
        if what == 'drop':
            return
        copied = copy.deepcopy(msg)
        _later(graph.now + round((what or 0) * 1e9), lambda: self.node in graph.nodes and self.callback(copied))


def _match(pub, sub):
    return pub.msg_type is sub.msg_type and _clash(pub.qos, sub.qos) is None


def _meet(pub, sub):
    """A publisher and subscriber find each other. ROS 2 calls this discovery."""
    if pub.topic != sub.topic or pub.msg_type is not sub.msg_type:
        return
    clash = _clash(pub.qos, sub.qos)
    if clash:
        graph.warnings.append(f'{sub.topic}: {sub.node.get_name()} asks for more {clash} than {pub.node.get_name()} offers')
    elif sub.qos.durability is DurabilityPolicy.TRANSIENT_LOCAL:
        for msg in pub.kept:
            sub.send(msg)


class Node:
    """A named part of the robot program. rclpy.node.Node in the real library."""

    def __init__(self, node_name):
        self._name = node_name
        self._given, graph.given = graph.given, {}
        self._parameters = {}
        self.publishers = []
        self.subscriptions = []
        self.services = {}
        self.actions = {}
        graph.nodes.append(self)

    def get_name(self):
        return self._name

    def create_publisher(self, msg_type, topic, qos_profile):
        pub = Publisher(self, msg_type, topic, qos_profile)
        self.publishers.append(pub)
        for node in graph.nodes:
            for sub in node.subscriptions:
                _meet(pub, sub)
        return pub

    def create_subscription(self, msg_type, topic, callback, qos_profile):
        sub = Subscription(self, msg_type, topic, callback, qos_profile)
        self.subscriptions.append(sub)
        for node in graph.nodes:
            for pub in node.publishers:
                _meet(pub, sub)
        return sub

    def create_timer(self, timer_period_sec, callback):
        """Calls back every period. The first call comes one period from now."""
        _callable(callback)
        period = round(timer_period_sec * 1e9)
        if period <= 0:
            raise ValueError('a timer period must be more than 0 seconds')
        timer = SimpleNamespace(on=True)
        timer.cancel = lambda: setattr(timer, 'on', False)

        def ring(when):
            if timer.on and self in graph.nodes:
                _later(when + period, lambda: ring(when + period))
                callback()
        first = graph.now + period
        _later(first, lambda: ring(first))
        return timer

    def create_service(self, srv_type, srv_name, callback):
        _callable(callback)
        self.services[_full(srv_name)] = (srv_type, callback)

    def declare_parameter(self, name, value):
        """Uses the value from the launch file if there is one, or this value if not."""
        self._parameters[name] = SimpleNamespace(name=name, value=self._given.get(name, value))
        return self._parameters[name]

    def get_parameter(self, name):
        if name not in self._parameters:
            raise KeyError(f'parameter {name} has not been declared')
        return self._parameters[name]

    def get_clock(self):
        return SimpleNamespace(now=lambda: Time(nanoseconds=graph.now))

    def get_logger(self):
        return SimpleNamespace(info=lambda words: print(f'{self._name}: {words}'))

    def destroy_node(self):
        if self in graph.nodes:
            graph.nodes.remove(self)


# Services and actions

def call_service(name, **fields):
    """Sends one request and waits for the response."""
    for node in graph.nodes:
        if _full(name) in node.services:
            kind, callback = node.services[_full(name)]
            return callback(kind.Request(**fields), kind.Response())
    raise LookupError(f'there is no service called {name}')


class ActionServer:
    """rclpy.action.ActionServer in the real library."""

    def __init__(self, node, action_type, action_name, execute_callback):
        _callable(execute_callback)
        node.actions[_full(action_name)] = (action_type, execute_callback)


class GoalHandle:
    def __init__(self, request, cancel_after):
        self.request = request
        self.feedback = []
        self.status = 'executing'
        self._cancel = None if cancel_after is None else graph.now + round(cancel_after * 1e9)

    @property
    def is_cancel_requested(self):
        return self._cancel is not None and graph.now >= self._cancel

    def publish_feedback(self, feedback):
        self.feedback.append(copy.deepcopy(feedback))

    def succeed(self):
        self.status = 'succeeded'

    def canceled(self):
        self.status = 'canceled'

    def abort(self):
        self.status = 'aborted'


def send_goal(name, cancel_after=None, **fields):
    """Runs one goal. cancel_after is when the client asks it to stop, in seconds. Returns the handle and the result."""
    for node in graph.nodes:
        if _full(name) in node.actions:
            kind, work = node.actions[_full(name)]
            handle = GoalHandle(kind.Goal(**fields), cancel_after)
            result = work(handle)
            if handle.status == 'executing':
                handle.status = 'aborted'
            return handle, result
    raise LookupError(f'there is no action called {name}')


# Launch files

class LaunchDescription:
    def __init__(self, entities=()):
        self.entities = list(entities)


class LaunchNode:
    """Says which executable to start, and with which parameters. launch_ros.actions.Node in the real library."""

    def __init__(self, *, package, executable, name=None, parameters=()):
        self.package, self.executable, self.name = package, executable, name
        self.parameters = {k: v for p in parameters for k, v in p.items()}


actions = SimpleNamespace(Node=LaunchNode)


def start(description, executables):
    """Starts each node in a launch description. executables maps (package, executable) to a node class."""
    started = []
    for item in description.entities:
        make = executables.get((item.package, item.executable))
        if make is None:
            raise LookupError(f'there is no executable {item.executable} in package {item.package}')
        graph.given = dict(item.parameters)
        node = make()
        if item.name:
            node._name = item.name
        started.append(node)
    return started


reset()
`
const extra = { 'ros_teaching.py': rosTeaching }
export const ros: CoreLesson[] = [
  {
    id: 'masc-087',
    will: 'You’ll search a ROS 2 graph for the nodes that send depth and the nodes that use it.',
    matters: 'This matters because before you change the depth sensor you need to know who will notice.',
    minutes: '10–15',
    needs: ['l3', 'masc-041'],
    success: 'You list the exact publishers and subscribers of any topic, and a similar topic name does not confuse you.',
    watch: 'Which program produces motion commands and which one draws the moving turtle?',
    after: 'The keyboard node publishes commands. The simulation node receives them. Look for that direction in the graph, then identify who publishes depth and who uses it on Nautilus.',
    explain: [
      'ROS 2 is another set of tools for joining robot programs together. You have met the ideas in MOOS, with other names. A program contains nodes. A named stream of messages is a topic, such as /depth. A node publishes to a topic or subscribes to it.',
      'The big difference is the middle. MOOS has one database that every message passes through. In ROS 2 there is none. Nodes find each other on the network and send directly, which is called discovery. Nothing keeps the last value for you unless you ask for it.',
      'The graph is the picture of which nodes share which topics. In this lesson it is a dictionary. `graph["helm"]["subscribes"]` is the list of topics that helm listens to.',
      'Match whole names. /depth and /depth_filtered are separate topics, as different as two radio channels. In Python, `"/depth" in some_list` looks for a whole item, but `"/depth" in some_text` finds it inside a longer word.',
      'The browser cannot run ROS 2. This module uses a small teaching version in `ros_teaching.py`. On a real install you would ask `ros2 node info /helm`, or `ros2 topic info /depth --verbose` for everyone on one topic.',
    ],
    predict: {
      ask: 'helm subscribes to /depth_filtered only. You stop the node that publishes /depth. Does helm notice?',
      choices: [
        { text: 'No, it never used /depth', why: 'It does not use it directly. Something has to turn /depth into /depth_filtered, and that node has lost its input.' },
        { text: 'Yes, through the filter node', right: true, why: 'Yes. The filter stops receiving, so it stops sending. Follow the graph one step at a time.' },
        { text: 'Yes, because the names both start with /depth', why: 'The names being alike means nothing to ROS 2. Only the exact topic counts.' },
      ],
    },
    steps: [
      'Press Run. Read the graph, work out who publishes /depth yourself, then compare the answer.',
      'Look only in the publishes list of each node, and match the whole topic.',
      'Do the same for subscribers.',
      'Submit. Other graphs are searched, including a topic nobody uses.',
    ],
    hints: [
      'The starter turns everything about a node into one piece of text. That mixes the two lists together.',
      '`graph[name]["publishes"]` is a list, so `in` looks for a whole topic.',
      '`if topic in graph[name]["publishes"]:` then append to publishers. Write a second if for "subscribes".',
    ],
    cause: { text: 'If a similar topic is matched, you are searching text and not a list. For dictionaries, go back to', lesson: 'masc-041' },
    gained: 'You can now see who depends on any measurement before you touch it.',
    task: {
      kind: 'code',
      file: 'graph.py',
      extra,
      starter: py`def endpoints(graph, topic):
    """The names of the nodes that publish a topic, and of those that subscribe to it."""
    publishers = []
    subscribers = []
    for name in graph:
        if topic in str(graph[name]):
            publishers.append(name)
    return {"publishers": publishers, "subscribers": subscribers}
`,
      solution: py`def endpoints(graph, topic):
    """The names of the nodes that publish a topic, and of those that subscribe to it."""
    publishers = []
    subscribers = []
    for name in graph:
        if topic in graph[name]["publishes"]:
            publishers.append(name)
        if topic in graph[name]["subscribes"]:
            subscribers.append(name)
    return {"publishers": publishers, "subscribers": subscribers}
`,
      harness: py`import ros_teaching as ros
from check import *

endpoints = load('graph.py')['endpoints']


def build(nodes):
    """Makes real teaching nodes, then reads the graph back from them."""
    ros.reset()
    for name, publishes, subscribes in nodes:
        n = ros.Node(name)
        for topic in publishes:
            n.create_publisher(ros.Depth if 'depth' in topic else ros.Float64, topic, 10)
        for topic in subscribes:
            n.create_subscription(ros.Depth if 'depth' in topic else ros.Float64, topic, lambda msg: None, 10)
    return ros.describe()


def ask(graph, topic):
    def work():
        got = endpoints(graph, topic)
        return [sorted(got['publishers']), sorted(got['subscribers'])]
    return attempt(work)


nautilus = build([
    ('depth_sensor', ['/depth'], []),
    ('depth_filter', ['/depth_filtered'], ['/depth']),
    ('compass', ['/heading'], []),
    ('helm', ['/rudder'], ['/depth_filtered', '/heading']),
    ('logger', [], ['/depth', '/heading', '/rudder']),
])
print('Teaching version of ROS 2, not the real one.')
for name, lists in nautilus.items():
    print(f'  {name}: publishes {lists["publishes"]}, subscribes {lists["subscribes"]}')
print('Your answer for /depth:', attempt(lambda: endpoints(nautilus, '/depth')))
if submitting():
    expect('The sources of /depth', attempt(lambda: ask(nautilus, '/depth')[0]), ['depth_sensor'], 'Look in the publishes list only.')
    expect('The users of /depth', attempt(lambda: ask(nautilus, '/depth')[1]), ['depth_filter', 'logger'], 'Look in the subscribes list. helm uses /depth_filtered, which is another topic.')
    expect('A topic with a longer name', ask(nautilus, '/depth_filtered'), [['depth_filter'], ['helm']], 'Match the whole topic name.')
    expect('A topic nobody uses', ask(nautilus, '/salinity'), [[], []], 'Both lists should stay empty.')
    other = build([('sonar', ['/altitude'], []), ('helm', ['/goal_depth'], []), ('operator', ['/goal_depth'], []), ('pilot', ['/fins'], ['/goal_depth'])])
    expect('A command with two senders', ask(other, '/goal_depth'), [['helm', 'operator'], ['pilot']], 'List every publisher. Two of them on one command is worth finding.')
    expect('A topic with no listener', ask(other, '/altitude'), [['sonar'], []], 'A topic can have a publisher and no subscribers.')
`,
    },
  },
  {
    id: 'masc-088',
    will: 'You’ll repair a small ROS 2 package and start its node by the right name.',
    matters: 'This matters because ROS 2 starts programs by package and executable, not by the name of a file.',
    minutes: '15–20',
    needs: ['bench', 'masc-087'],
    success: 'The package builds, its entry point finds the function in the code, and your command starts the node.',
    watch: 'Why does the video name one package in the build command?',
    after: 'The video makes a C++ package with ament_cmake. Yours is a Python package, where setup.py does the job that CMakeLists.txt does there. Both are built with colcon.',
    explain: [
      'A package is a folder that holds one piece of a robot with a description of it. package.xml gives its name and what it needs. setup.py says how to install it.',
      'Three names are easy to mix up. The package is nautilus_sensors. The file with the code is depth_node.py. The executable is the name you type to start it, and you choose it in setup.py.',
      'Each executable is one line in console_scripts: `"read_depth = nautilus_sensors.depth_node:main"`. Read it from left to right. The name read_depth runs, in the package nautilus_sensors, in the file depth_node, the function main. If that function does not exist, the package still installs, and the mistake only shows when you start it.',
      'This page reads your files with a teaching version of the tools. It does not run colcon or ROS 2. On a real install, `ros2 pkg create --build-type ament_python nautilus_sensors` makes the folder and its other small files. Then you would type `colcon build --packages-select nautilus_sensors`, `source install/setup.bash` so the terminal can find the result, and the line in run.sh.',
      'In MOOS the executable name goes on a Run line in the mission file.',
    ],
    predict: {
      ask: 'setup.py has `"read_depth = nautilus_sensors.depth_node:main"`. What do you type to start it?',
      choices: [
        { text: '`ros2 run nautilus_sensors depth_node.py`', why: 'That is the file. ROS 2 looks for an executable name.' },
        { text: '`ros2 run nautilus_sensors read_depth`', right: true, why: 'Yes. The package, then the name on the left of the = sign.' },
        { text: '`ros2 run read_depth main`', why: 'The package comes first, and main is the function inside the code.' },
      ],
    },
    steps: [
      'Press Run. Read what happens when the executable is started.',
      'Look at setup.py. The function in depth_node.py is called main. Make the entry point name it.',
      'Open run.sh. Change the last word to the executable’s name.',
      'Submit.',
    ],
    hints: [
      'There is one mistake in each file.',
      'In setup.py, look after the colon.',
      '`"read_depth = nautilus_sensors.depth_node:main",` and `ros2 run nautilus_sensors read_depth`',
    ],
    cause: { text: 'If it says there is no such executable, the name in run.sh differs from the one in setup.py. For what a build makes, go back to', lesson: 'bench' },
    gained: 'Nautilus’s depth node is now in a package that can be built and started by name.',
    task: {
      kind: 'code',
      file: 'setup.py',
      extra: {
        ...extra,
        'package.xml': `<?xml version="1.0"?>
<package format="3">
  <name>nautilus_sensors</name>
  <version>0.1.0</version>
  <description>Reads the depth sensor on Nautilus.</description>
  <maintainer email="you@example.com">You</maintainer>
  <license>MIT</license>
  <exec_depend>rclpy</exec_depend>
  <export>
    <build_type>ament_python</build_type>
  </export>
</package>
`,
        'depth_node.py': py`# In a real package this file sits in a folder called nautilus_sensors, next to setup.py.
from ros_teaching import Node


class DepthNode(Node):
    def __init__(self):
        super().__init__("depth_node")
        self.get_logger().info("depth node is running")


def main():
    # A real one also calls rclpy.init() first and rclpy.spin(node) after.
    DepthNode()
`,
      },
      starter: py`from setuptools import setup

package_name = "nautilus_sensors"

setup(
    name=package_name,
    version="0.1.0",
    packages=[package_name],
    data_files=[
        ("share/ament_index/resource_index/packages", ["resource/" + package_name]),
        ("share/" + package_name, ["package.xml"]),
    ],
    install_requires=["setuptools"],
    entry_points={
        "console_scripts": [
            "read_depth = nautilus_sensors.depth_node:start",
        ],
    },
)
`,
      solution: py`from setuptools import setup

package_name = "nautilus_sensors"

setup(
    name=package_name,
    version="0.1.0",
    packages=[package_name],
    data_files=[
        ("share/ament_index/resource_index/packages", ["resource/" + package_name]),
        ("share/" + package_name, ["package.xml"]),
    ],
    install_requires=["setuptools"],
    entry_points={
        "console_scripts": [
            "read_depth = nautilus_sensors.depth_node:main",
        ],
    },
)
`,
      others: [
        {
          file: 'run.sh',
          starter: `# Starts the depth node. The form is: ros2 run <package> <executable>
ros2 run nautilus_sensors depth_node.py
`,
          solution: `# Starts the depth node. The form is: ros2 run <package> <executable>
ros2 run nautilus_sensors read_depth
`,
        },
      ],
      harness: py`import re
import sys
import types
import ros_teaching as ros
from check import *

# Stands in for setuptools, so the arguments to setup() can be read without installing anything.
made = {}
fake = types.ModuleType('setuptools')
fake.setup = lambda **given: made.update(given)
fake.find_packages = lambda **given: ['nautilus_sensors']
sys.modules['setuptools'] = fake
error = attempt(lambda: load('setup.py') and '')
with open('package.xml') as f:
    described = re.search('<name>(.*?)</name>', f.read()).group(1)
code = load('depth_node.py')


def entries():
    """Executable name to [module, function], from console_scripts."""
    found = {}
    for line in (made.get('entry_points') or {}).get('console_scripts', []):
        name, _, target = line.partition('=')
        module, _, function = target.partition(':')
        found[name.strip()] = [module.strip(), function.strip()]
    return found


def trouble(module, function):
    """Why an entry point cannot run, or an empty text."""
    if module != f'{described}.depth_node':
        return f'there is no module {module}'
    if not callable(code.get(function)):
        return f'depth_node has no function called {function or "(nothing)"}'
    return ''


def launch(words):
    """A teaching stand-in for ros2 run."""
    if words[:2] != ['ros2', 'run'] or len(words) != 4:
        return 'the command should be: ros2 run <package> <executable>'
    if words[2] != made.get('name'):
        return f'there is no package called {words[2]}'
    if words[3] not in entries():
        return f'the package has no executable called {words[3]}'
    wrong = trouble(*entries()[words[3]])
    if wrong:
        return wrong
    ros.reset()
    return printed(code[entries()[words[3]][1]]).strip()


with open('run.sh') as f:
    commands = [line.split() for line in f if line.strip() and not line.strip().startswith('#')]
command = commands[-1] if commands else []
print('A teaching check of your package. This is not colcon or ros2.')
if error:
    print(error)
print('Package:', made.get('name'))
for name, (module, function) in entries().items():
    print(f'Executable {name} runs {function} in {module}.', trouble(module, function) and 'Problem: ' + trouble(module, function))
print('>', ' '.join(command))
print(launch(command))
if submitting():
    expect('The package has one name', made.get('name'), described, 'The name in setup.py has to match the one in package.xml.')
    problems = [trouble(*e) for e in entries().values()]
    check('The entry point finds its function', bool(problems) and not any(problems), '; '.join(p for p in problems if p) or (f'{len(problems)} found' if problems else 'no executables'), 'After the colon, name the function that is in depth_node.py.')
    check('The command names the package', len(command) == 4 and command[2] == described, ' '.join(command), 'The third word is the package, nautilus_sensors.')
    check('The command names an executable', len(command) == 4 and command[3] in entries(), ' '.join(command), 'The last word is the name on the left of the = sign in setup.py. It is not a file.')
    check('The command starts the node', 'depth node is running' in launch(command), launch(command), 'Fix the entry point and the command, then it will start.')
`,
    },
  },
  {
    id: 'masc-089',
    will: 'You’ll put a sensor reading into the ROS 2 message type made for it, with its time.',
    matters: 'This matters because a pressure sent in the wrong unit is off by a thousand, and every program downstream believes it.',
    minutes: '15–20',
    needs: ['masc-034', 'masc-042', 'masc-087'],
    success: 'Temperature and pressure go out in the right type and unit, stamped with the time they were measured.',
    watch: 'The first program prints a count. Why can the other nodes still miss it?',
    after: 'Printing a number lets a person see it. Publishing a typed message lets another node receive it. Include the measurement time, so the receiver knows how old the sample is.',
    explain: [
      'In MOOS a message is a name with one number or one piece of text. ROS 2 messages have a type, which lists their fields and the unit of each. Both ends must use the same type, or they never connect.',
      'Temperature has a field called temperature, in degrees Celsius. FluidPressure has one called fluid_pressure, in pascals. Nautilus’s sensor gives kilopascals, so multiply by 1,000. 201.875 kPa is 201,875 Pa.',
      'Both types start with a header. Its stamp is when the reading was taken, and its frame_id says which sensor took it. MOOS adds the time for you. In ROS 2 you fill it in.',
      'The stamp is two whole numbers, sec and nanosec. A nanosecond is a billionth of a second. So 12.25 s becomes sec = 12 and nanosec = 250,000,000. In Python, `int(12.25)` gives 12, and `round()` gives the nearest whole number.',
      'If no type suits a reading, return None. Do not squeeze it into the wrong one.',
      'The types here are copies in a teaching version. Real ones come from the package sensor_msgs, and `ros2 interface show sensor_msgs/msg/FluidPressure` prints the fields and units.',
    ],
    predict: {
      ask: 'You send 201.875 in fluid_pressure without converting it. What does another program think?',
      choices: [
        { text: 'About 10 m deep', why: 'That would be right for kilopascals. The field is defined in pascals.' },
        { text: 'Almost no pressure at all', right: true, why: 'Yes. 201.875 Pa is about 0.2% of normal air pressure, so the depth comes out wrong.' },
        { text: 'The message is refused', why: 'It is a valid number. ROS 2 checks the type of a field, not whether the value makes sense.' },
      ],
    },
    steps: [
      'Press Run. The pressure goes out as a temperature, and every stamp is 0.',
      'Use Temperature for temperature, FluidPressure for pressure and None for anything else. Convert the unit for pressure.',
      'Fill in sec, nanosec and frame_id. The frame is "ctd".',
      'Submit. It is tested with other readings and with a sensor that has no type here.',
    ],
    hints: [
      'Use if, elif and else on `reading["kind"]`. The header lines are the same for both types, so they can come after.',
      'The fraction of a second is `reading["time"] - int(reading["time"])`. Multiply it by 1e9, which is a billion, and round it.',
      '`msg.header.stamp.sec = int(reading["time"])` and `msg.header.stamp.nanosec = round((reading["time"] - int(reading["time"])) * 1e9)`',
    ],
    cause: { text: 'If pressure is a thousand times too small, it is still in kilopascals. For pressure and its unit, go back to', lesson: 'masc-042' },
    gained: 'Nautilus’s readings now carry their type, unit, time and source together.',
    task: {
      kind: 'code',
      file: 'message.py',
      extra,
      starter: py`# On a real install: from sensor_msgs.msg import FluidPressure, Temperature
from ros_teaching import FluidPressure, Temperature


def to_message(reading):
    """Turns a reading from the CTD into a ROS 2 message, or None if no type suits it.

    reading has a kind, a value and a time in seconds.
    Temperature is in degrees Celsius. Pressure is in kilopascals.
    """
    msg = Temperature()
    msg.temperature = reading["value"]
    return msg
`,
      solution: py`# On a real install: from sensor_msgs.msg import FluidPressure, Temperature
from ros_teaching import FluidPressure, Temperature


def to_message(reading):
    """Turns a reading from the CTD into a ROS 2 message, or None if no type suits it.

    reading has a kind, a value and a time in seconds.
    Temperature is in degrees Celsius. Pressure is in kilopascals.
    """
    if reading["kind"] == "temperature":
        msg = Temperature()
        msg.temperature = reading["value"]
    elif reading["kind"] == "pressure":
        msg = FluidPressure()
        msg.fluid_pressure = reading["value"] * 1000
    else:
        return None
    msg.header.stamp.sec = int(reading["time"])
    msg.header.stamp.nanosec = round((reading["time"] - int(reading["time"])) * 1e9)
    msg.header.frame_id = "ctd"
    return msg
`,
      harness: py`from ros_teaching import FluidPressure, Temperature
from check import *

to_message = load('message.py')['to_message']


def send(kind, value, time):
    return attempt(lambda: to_message({'kind': kind, 'value': value, 'time': time}))


def part(msg, *names):
    """Reads msg.a.b, or says what is wrong."""
    for name in names:
        if not hasattr(msg, name):
            return f'{type(msg).__name__} has no {name}' if not isinstance(msg, str) else msg
        msg = getattr(msg, name)
    return msg


print('Teaching message types, not the real packages.')
for reading in (('temperature', 14.2, 12.25), ('pressure', 201.875, 12.5), ('light', 3.1, 13)):
    print(reading, '->', send(*reading))
if submitting():
    t, p = send('temperature', -1.5, 7.5), send('pressure', 502.975, 1830.125)
    check('Temperature uses its own type', isinstance(t, Temperature), type(t).__name__, 'Return a Temperature message for this kind.')
    check('Pressure uses its own type', isinstance(p, FluidPressure), type(p).__name__, 'Return a FluidPressure message for this kind.')
    expect('The temperature is kept, even below zero', part(t, 'temperature'), -1.5, 'Store the value in temperature as it is.', ' C')
    expect('The pressure is in pascals', part(p, 'fluid_pressure'), 502975, 'Multiply kilopascals by 1,000.')

    def stamp(msg):
        return [part(msg, 'header', 'stamp', 'sec'), part(msg, 'header', 'stamp', 'nanosec')]
    expect('The stamp is the time of the reading', stamp(p), [1830, 125000000], 'sec is the whole seconds. nanosec is the rest, multiplied by 1e9.')
    first = send('temperature', 15, 0)
    expect('Time zero works', stamp(first), [0, 0], 'A reading at launch has a stamp of 0 and 0.')
    whole = [type(v).__name__ for v in stamp(p) + stamp(t)]
    expect('The stamp holds whole numbers', whole, ['int'] * 4, 'Real ROS 2 refuses a fraction here. Use int for sec and round for nanosec.')
    expect('The frame names the sensor', part(t, 'header', 'frame_id'), 'ctd', 'Set header.frame_id to "ctd".')
    expect('A reading with no suitable type gives None', send('light', 3.1, 5), None, 'Return None for any other kind.')
`,
    },
  },
  {
    id: 'masc-090',
    will: 'You’ll write a ROS 2 node that publishes Nautilus’s depth twice a second.',
    matters: 'This matters because controllers and loggers expect depth at a steady rate, with the time it was measured.',
    minutes: '15–20',
    needs: ['masc-035', 'l4', 'masc-089'],
    success: 'The node sends a fresh, stamped depth every 0.5 s for as long as it runs.',
    watch: 'What moves the turtle now, in place of pressing keys on the keyboard?',
    after: 'This cut of the video sets up the file and the start of the class. The timer and the publishing are yours to write.',
    explain: [
      'A Python class is like one in C++ with different spelling. `__init__` is the constructor. self is the object itself, and every method takes it first. `self.publisher` is a member. `class DepthPublisher(Node)` means it is a kind of Node, and `super().__init__("depth_publisher")` runs Node’s own constructor and gives the node its name.',
      '`self.create_publisher(Depth, "depth", 10)` makes something you can publish with. It needs the message type, the topic and how many messages to hold if the other end is slow.',
      'A node does not loop. It asks for a timer, as in `self.create_timer(0.5, self.publish_depth)`, and ROS 2 calls your method every 0.5 s. Write the method’s name with no brackets. With brackets you would run it once, straight away.',
      '`self.get_clock().now().to_msg()` gives the time in the form that `msg.header.stamp` needs.',
      'In MOOS, AppTick sets the rate, Iterate is the method and `Notify` is the publish call.',
      'This page is a teaching version on simulated time. A real script also calls `rclpy.init()`, then `rclpy.spin(node)` to keep the node alive. To check the real rate, use `ros2 topic hz /depth`.',
    ],
    predict: {
      ask: 'You write `self.create_timer(0.5, self.publish_depth())`, with brackets. What happens?',
      choices: [
        { text: 'It publishes every 0.5 s', why: 'The brackets run the method now and pass its answer, which is None, to the timer.' },
        { text: 'It runs once, then there is an error', right: true, why: 'Yes. The timer is given None, and None cannot be called.' },
        { text: 'It publishes twice as fast', why: 'The number sets the period. The brackets change what is called, not how often.' },
      ],
    },
    steps: [
      'Press Run. One depth is published when the node starts, and nothing after it.',
      'Replace the single call in `__init__` with a timer of 0.5 s.',
      'Before publishing, set `msg.header.stamp` from the node’s clock.',
      'Submit. It runs for longer and with a different dive.',
    ],
    hints: [
      'The last line of `__init__` runs once. Ask for it to be run again and again.',
      '`create_timer` takes the period in seconds and then the method.',
      '`self.create_timer(0.5, self.publish_depth)` and `msg.header.stamp = self.get_clock().now().to_msg()`',
    ],
    cause: { text: 'If it says the callback must be a name, there are brackets after the method. For classes and constructors, go back to', lesson: 'masc-035' },
    gained: 'Nautilus can now send its depth to any ROS 2 program that wants it.',
    task: {
      kind: 'code',
      file: 'depth_publisher.py',
      extra,
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Published'] },
      starter: py`# On a real install: from rclpy.node import Node, and Depth from your own message package.
from ros_teaching import Depth, Node


class DepthPublisher(Node):
    """Publishes the depth of Nautilus every 0.5 seconds."""

    def __init__(self, sensor):
        super().__init__("depth_publisher")
        self.sensor = sensor   # self.sensor() measures the depth now, in metres
        self.publisher = self.create_publisher(Depth, "depth", 10)
        self.publish_depth()

    def publish_depth(self):
        msg = Depth()
        msg.depth = self.sensor()
        self.publisher.publish(msg)
`,
      solution: py`# On a real install: from rclpy.node import Node, and Depth from your own message package.
from ros_teaching import Depth, Node


class DepthPublisher(Node):
    """Publishes the depth of Nautilus every 0.5 seconds."""

    def __init__(self, sensor):
        super().__init__("depth_publisher")
        self.sensor = sensor   # self.sensor() measures the depth now, in metres
        self.publisher = self.create_publisher(Depth, "depth", 10)
        self.create_timer(0.5, self.publish_depth)

    def publish_depth(self):
        msg = Depth()
        msg.header.stamp = self.get_clock().now().to_msg()
        msg.depth = self.sensor()
        self.publisher.publish(msg)
`,
      harness: py`import math
import ros_teaching as ros
from check import *

DepthPublisher = load('depth_publisher.py')['DepthPublisher']


def dive(t):
    """A simple teaching dive: down to 10 m and back."""
    return round(5 - 5 * math.cos(t * math.pi / 10), 4)


def run(profile, seconds, begin=0):
    """Runs the node with a listener, starting at begin. Returns [arrival time, stamp time, depth] for each message."""
    ros.reset()
    heard = []
    listener = ros.Node('listener')
    listener.create_subscription(ros.Depth, '/depth', lambda m: heard.append([ros.now(), ros.Time.from_msg(m.header.stamp).nanoseconds / 1e9, m.depth]), 10)
    ros.spin_for(begin)
    DepthPublisher(lambda: profile(ros.now()))
    ros.spin_for(seconds)
    return heard


got = attempt(lambda: run(dive, 20))
print('Teaching version of ROS 2 on simulated time.')
if isinstance(got, list):
    print('Messages in 20 s:', len(got))
    for at, stamp, depth in got[:4]:
        print(f'  arrived {at} s, stamped {stamp} s, depth {depth} m')
    for at, stamp, depth in got:
        row(at, depth)
    say(f'Depths published in 20 s: {len(got)}. At one every 0.5 s there should be 40.')
else:
    print(got)
if submitting():
    other = attempt(lambda: run(lambda t: 0.25 * t - 1, 60, 3))
    times = [m[0] for m in other] if isinstance(other, list) else []
    check('It keeps publishing', len(times) in (120, 121), f'{len(times)} in 60 s, expected 120' if isinstance(other, list) else other, 'Use create_timer, so the method is called again and again.')
    gaps = sorted({round(b - a, 6) for a, b in zip(times, times[1:])})
    expect('Every gap is 0.5 s', gaps, [0.5], 'The first input of create_timer is the period in seconds.')
    late = attempt(lambda: max(abs(m[0] - m[1]) for m in other))
    expect('Each message is stamped when it is measured', late, 0, 'Set msg.header.stamp from the clock every time you publish.', ' s out')
    wrong = attempt(lambda: max(abs(m[2] - (0.25 * m[0] - 1)) for m in other))
    expect('Each depth is a fresh reading', wrong, 0, 'Call self.sensor() inside publish_depth, not in __init__.', ' m out')
    expect('The topic is /depth', attempt(lambda: [p.topic for n in ros.graph.nodes for p in n.publishers]), ['/depth'], 'Publish on "depth" and nothing else.')
`,
    },
  },
  {
    id: 'masc-091',
    will: 'You’ll write a node that holds the latest depth and says when it is too old to use.',
    matters: 'This matters because a depth that stopped updating still looks like a depth.',
    minutes: '15–20',
    needs: ['tester', 'masc-090'],
    success: 'The node follows your publisher, calls the depth stale after 2 s of silence, and is not fooled by late messages.',
    watch: 'Before writing the subscriber, which two things do you need to know about the topic?',
    after: 'The video subscribes to the position of a turtle. You’ll subscribe to the depth from the publisher you wrote in the last lesson.',
    explain: [
      'A subscriber gives ROS 2 a method to call when a message comes. `self.create_subscription(Depth, "depth", self.on_depth, 10)` means that each new depth arrives at `on_depth` as msg. This is called a callback.',
      'The callback should be short. Store what you need and return, because while it runs the node can do nothing else.',
      'If no messages come, the callback never runs. So it cannot tell you that the sensor has stopped. Something else has to compare the clock with the last message, and here that is `stale`.',
      'Use the stamp, which is when the depth was measured. If the network holds a message for 3 s, it has only now arrived and is already 3 s old. `stamp.sec + stamp.nanosec / 1e9` gives seconds, and `self.get_clock().now().nanoseconds / 1e9` is the time now in seconds.',
      'Before the first message there is no depth, so that counts as stale too.',
      'This is a teaching version. On a real install, `ros2 topic echo /depth` shows each message as it comes. In MOOS, a new subscriber is sent the last value at once. Here you wait for the next one.',
    ],
    predict: {
      ask: 'The publisher stops. How often does `on_depth` run after that?',
      choices: [
        { text: 'Every 0.5 s with the old depth', why: 'Nothing repeats the last message. The callback only runs when a new one arrives.' },
        { text: 'Never', right: true, why: 'Yes. That is why the check for old data has to be somewhere else.' },
        { text: 'Once, with an error', why: 'ROS 2 does not tell a subscriber that a publisher has gone quiet.' },
      ],
    },
    steps: [
      'Press Run. Your own publisher is used. Its messages are lost from 6 s to 12 s, and the line goes flat.',
      'In `on_depth`, store the time from the message’s stamp in `self.taken`, in seconds.',
      'In `stale`, return True when there is no reading or it was taken more than 2 s ago.',
      'Submit. One test delivers every message 3 s late.',
    ],
    hints: [
      '`self.taken` starts as None and is never changed.',
      'In `stale`, deal with None first, then subtract.',
      '`self.taken = msg.header.stamp.sec + msg.header.stamp.nanosec / 1e9` and `return self.taken is None or self.get_clock().now().nanoseconds / 1e9 - self.taken > 2`',
    ],
    cause: { text: 'If late messages look fresh, you stored the time they arrived. For the age of a message, go back to', lesson: 'tester' },
    gained: 'Nautilus’s ROS 2 programs can now tell a live depth from a frozen one.',
    task: {
      kind: 'code',
      file: 'monitor.py',
      extra,
      uses: ['masc-090'],
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Latest reading', 'True depth'] },
      starter: py`# On a real install: from rclpy.node import Node, and Depth from your own message package.
from ros_teaching import Depth, Node


class DepthMonitor(Node):
    """Keeps the newest depth and says when it is stale."""

    def __init__(self):
        super().__init__("depth_monitor")
        self.latest = None   # metres
        self.taken = None    # when it was measured, in seconds
        self.create_subscription(Depth, "depth", self.on_depth, 10)

    def on_depth(self, msg):
        self.latest = msg.depth

    def stale(self):
        """True if there is no reading, or it was taken more than 2 seconds ago."""
        return self.latest is None
`,
      solution: py`# On a real install: from rclpy.node import Node, and Depth from your own message package.
from ros_teaching import Depth, Node


class DepthMonitor(Node):
    """Keeps the newest depth and says when it is stale."""

    def __init__(self):
        super().__init__("depth_monitor")
        self.latest = None   # metres
        self.taken = None    # when it was measured, in seconds
        self.create_subscription(Depth, "depth", self.on_depth, 10)

    def on_depth(self, msg):
        self.latest = msg.depth
        self.taken = msg.header.stamp.sec + msg.header.stamp.nanosec / 1e9

    def stale(self):
        """True if there is no reading, or it was taken more than 2 seconds ago."""
        if self.taken is None:
            return True
        now = self.get_clock().now().nanoseconds / 1e9
        return now - self.taken > 2
`,
      harness: py`import math
import ros_teaching as ros
from check import *

DepthPublisher = load('depth_publisher.py')['DepthPublisher']
DepthMonitor = load('monitor.py')['DepthMonitor']


def dive(t):
    return round(6 - 6 * math.cos(t * math.pi / 15), 4)


def run(fault, seconds):
    """Runs both nodes. Returns {time: [latest, stale]} four times a second."""
    ros.reset()
    ros.graph.fault = fault
    monitor = DepthMonitor()
    DepthPublisher(lambda: dive(ros.now()))
    seen = {0: [monitor.latest, monitor.stale()]}
    for i in range(1, round(seconds * 4) + 1):
        ros.spin_for(0.25)
        seen[i / 4] = [monitor.latest, monitor.stale()]
    return seen


def lost(start, end):
    return lambda topic, t: 'drop' if start < t < end else None


seen = attempt(lambda: run(lost(6, 12), 20))
print('Teaching version of ROS 2 on simulated time.')
if isinstance(seen, dict):
    for t in (4, 7, 9, 11, 13):
        print(f'  {t} s: latest {seen[t][0]} m, true {dive(t)} m, stale {seen[t][1]}')
    for t, (latest, old) in seen.items():
        if latest is not None:
            row(t, latest, dive(t))
    bad = [t for t, s in seen.items() if 6 < t < 12 and s[1]]
    say(f'Messages are lost from 6 s to 12 s. You call the depth stale from {bad[0]:g} s.' if bad else 'Messages are lost from 6 s to 12 s, and the depth is never called stale.')
else:
    print(seen)
if submitting():
    def at(result, t, which):
        return attempt(lambda: result[t][which]) if isinstance(result, dict) else result
    gap = attempt(lambda: run(lost(10, 16), 24))
    expect('The latest depth is kept', at(gap, 5.25, 0), dive(5), 'Store msg.depth in self.latest.', ' m')
    expect('A regular depth is not stale', at(gap, 5.25, 1), False, 'Stale means more than 2 seconds old.')
    expect('Stale before the first message', at(gap, 0, 1), True, 'There is no reading yet, so return True when self.taken is None.')
    expect('Exactly 2 seconds old is still good', at(gap, 12, 1), False, 'Use >, and take the time from the stamp.')
    expect('A silent sensor becomes stale', at(gap, 12.25, 1), True, 'The callback does not run during silence. Compare the clock with self.taken in stale.')
    expect('Good again when messages return', at(gap, 17, 1), False, 'Store the new time in every callback.')
    slow = attempt(lambda: run(lambda topic, t: 3, 15))
    expect('Messages that arrive 3 s late are stale', at(slow, 12, 1), True, 'They were measured 3 s ago. Use the stamp, not the time they arrived.')
    near = attempt(lambda: run(lambda topic, t: 1, 15))
    expect('Messages that arrive 1 s late are fine', at(near, 12, 1), False, 'They are less than 2 s old.')
`,
    },
  },
  {
    id: 'masc-092',
    will: 'You’ll answer a quick request with a service, and run a long survey as an action that can be stopped.',
    matters: 'This matters because a survey that cannot be cancelled keeps the boat out there when you need it back.',
    minutes: '15–20',
    needs: ['masc-090', 'masc-091'],
    success: 'The snapshot answers at once. The survey reports each leg, and a cancel stops it before the next leg with the finished legs counted.',
    watch: 'Which communication pattern fits a single answer? Which one can describe a long job?',
    after: 'Use a service to return a snapshot. A survey action needs time, so it can report progress and accept cancellation while it runs.',
    explain: [
      'A topic is for values that keep coming. Some jobs are a question with an answer.',
      'A service takes one request and gives one response. It suits quick work, such as one temperature. The caller waits, hears nothing on the way and cannot call it off.',
      'An action is for work that takes time. The caller sends a goal. The server sends feedback while it works, can be asked to cancel, and gives a result at the end.',
      'An action server is given a method that receives a goal handle. `goal_handle.request.legs` is what was asked for. `goal_handle.publish_feedback(feedback)` reports progress. `goal_handle.is_cancel_requested` turns True when someone wants it stopped. Finish by calling `succeed()` or `canceled()`, then return the result.',
      'Cancelling is only a request. Your code has to look for it, at a point where stopping is safe. Here that is between legs.',
      'This is a teaching version, with one simplification. A real rclpy action server refuses every cancel unless you give it a cancel_callback that accepts, and the node must be able to answer while a leg is running. On a real install, `ros2 action send_goal` with `--feedback` starts a goal and shows its progress.',
    ],
    predict: {
      ask: 'A survey of 4 legs takes 10 s a leg. Someone cancels at 15 s, and your code checks before each leg. How many legs are finished?',
      choices: [
        { text: '1', why: 'Leg 2 is half done at 15 s, and nothing checks in the middle of a leg.' },
        { text: '2', right: true, why: 'Yes. Leg 2 ends at 20 s, then the check finds the request and stops.' },
        { text: '4', why: 'That is what happens when the code never looks.' },
      ],
    },
    steps: [
      'Press Run. The survey is a service, so the cancel at 15 s has nowhere to go and all 4 legs are driven.',
      'Replace its `create_service` line with `ActionServer(self, RunSurvey, "run_survey", self.run_survey)`. Keep the snapshot as it is.',
      'Change `run_survey` to take `goal_handle`. Make a result and a feedback, and report after every leg.',
      'Before each leg, look for a cancel. Submit.',
    ],
    hints: [
      'Start with `result = RunSurvey.Result()` and `feedback = RunSurvey.Feedback()`. Both have a field called legs_done.',
      'Inside the loop, the order is check for a cancel, drive, count, report.',
      '`if goal_handle.is_cancel_requested:` then `goal_handle.canceled()` and `return result`. After the loop, `goal_handle.succeed()` and `return result`.',
    ],
    cause: { text: 'If it says the goal was aborted, you returned without calling succeed or canceled. For how a node gives ROS 2 a method to call, go back to', lesson: 'masc-090' },
    gained: 'Nautilus can now be asked to survey, watched while it does it and called back.',
    task: {
      kind: 'code',
      file: 'survey.py',
      extra,
      starter: py`# On a real install: from rclpy.action import ActionServer, and the types from your own package.
from ros_teaching import ActionServer, Node, RunSurvey, SurveyLegs, TakeSnapshot


class Surveyor(Node):
    """Takes one temperature on request, and runs surveys."""

    def __init__(self, vehicle):
        super().__init__("surveyor")
        self.vehicle = vehicle
        self.create_service(TakeSnapshot, "snapshot", self.snapshot)
        self.create_service(SurveyLegs, "run_survey", self.run_survey)

    def snapshot(self, request, response):
        response.temperature = self.vehicle.temperature()
        return response

    def run_survey(self, request, response):
        for leg in range(request.legs):
            self.vehicle.drive_leg()   # takes 10 seconds
            response.legs_done += 1
        return response
`,
      solution: py`# On a real install: from rclpy.action import ActionServer, and the types from your own package.
from ros_teaching import ActionServer, Node, RunSurvey, SurveyLegs, TakeSnapshot


class Surveyor(Node):
    """Takes one temperature on request, and runs surveys."""

    def __init__(self, vehicle):
        super().__init__("surveyor")
        self.vehicle = vehicle
        self.create_service(TakeSnapshot, "snapshot", self.snapshot)
        ActionServer(self, RunSurvey, "run_survey", self.run_survey)

    def snapshot(self, request, response):
        response.temperature = self.vehicle.temperature()
        return response

    def run_survey(self, goal_handle):
        result = RunSurvey.Result()
        feedback = RunSurvey.Feedback()
        for leg in range(goal_handle.request.legs):
            if goal_handle.is_cancel_requested:
                goal_handle.canceled()
                return result
            self.vehicle.drive_leg()   # takes 10 seconds
            result.legs_done += 1
            feedback.legs_done = result.legs_done
            goal_handle.publish_feedback(feedback)
        goal_handle.succeed()
        return result
`,
      harness: py`import ros_teaching as ros
from check import *

Surveyor = load('survey.py')['Surveyor']


class Vehicle:
    """Stands in for Nautilus. Each leg takes 10 simulated seconds."""

    def __init__(self, water):
        self.water, self.legs = water, 0

    def temperature(self):
        return self.water

    def drive_leg(self):
        self.legs += 1
        ros.graph.now += 10 * 10**9


def survey(legs, cancel_after=None):
    """Returns [status, legs in the result, legs driven, feedback]."""
    def work():
        ros.reset()
        vehicle = Vehicle(14)
        node = Surveyor(vehicle)
        if '/run_survey' not in node.actions:
            if '/run_survey' not in node.services:
                return 'there is no run_survey'
            done = ros.call_service('run_survey', legs=legs)
            return ['answered as a service', done.legs_done, vehicle.legs, []]
        handle, result = ros.send_goal('run_survey', cancel_after=cancel_after, legs=legs)
        if not hasattr(result, 'legs_done'):
            return 'run_survey did not return a result'
        return [handle.status, result.legs_done, vehicle.legs, [getattr(f, 'legs_done', None) for f in handle.feedback]]
    return attempt(work)


def snapshot(water):
    def work():
        ros.reset()
        Surveyor(Vehicle(water))
        return ros.call_service('snapshot').temperature
    return attempt(work)


print('Teaching version of ROS 2 on simulated time.')
print('Snapshot:', snapshot(14.2), 'C')
print('A survey of 4 legs, with a cancel sent at 15 s:')
got = survey(4, 15)
if isinstance(got, list):
    print(f'  {got[0]}, {got[2]} legs driven, {got[2] * 10} s')
    print('  progress reports:', got[3] or 'none')
else:
    print(' ', got)
if submitting():
    expect('The snapshot is still a service', snapshot(9.75), 9.75, 'Leave the snapshot as it was. It is quick, so a service suits it.', ' C')
    full = survey(3)
    expect('A full survey succeeds', full[:3] if isinstance(full, list) else full, ['succeeded', 3, 3], 'Use ActionServer, count the legs in the result, and call goal_handle.succeed() at the end.')
    expect('Progress after every leg', full[3] if isinstance(full, list) else full, [1, 2, 3], 'Set feedback.legs_done and publish it inside the loop.')
    cut = survey(6, 25)
    expect('A cancel stops the boat', cut[2] if isinstance(cut, list) else cut, 3, 'Look at is_cancel_requested before each leg.', ' legs driven' if isinstance(cut, list) else '')
    expect('A cancel keeps the legs already done', cut[:2] if isinstance(cut, list) else cut, ['canceled', 3], 'Call goal_handle.canceled(), then return the result you have so far.')
    early = survey(2, 0)
    expect('A cancel before the first leg', early[:3] if isinstance(early, list) else early, ['canceled', 0, 0], 'Check before you drive, and not only after.')
    none = survey(0)
    expect('A survey of no legs', none[:3] if isinstance(none, list) else none, ['succeeded', 0, 0], 'The loop runs 0 times, then the goal succeeds.')
`,
    },
  },
  {
    id: 'masc-093',
    will: 'You’ll find out why a subscriber hears nothing, and fix its settings.',
    matters: 'This matters because two correct programs can share a topic and still never connect.',
    minutes: '15–20',
    needs: ['masc-090', 'masc-091'],
    success: 'You can tell which pairs of settings connect, the depth arrives, and a node that starts late still gets the plan.',
    watch: 'Why might two ROS 2 nodes agree on topic and type but still exchange no data?',
    after: 'A request for guaranteed delivery cannot be met by a publisher offering only best effort. Match the policies in the emulator.',
    explain: [
      'Each end of a topic has a quality of service, or QoS. It says how carefully messages are handled. Two parts matter here.',
      'Reliability is RELIABLE or BEST_EFFORT. Reliable sends a lost message again. Best effort does not, which suits a fast sensor, because the next reading is along soon.',
      'Durability is VOLATILE or TRANSIENT_LOCAL. Volatile keeps nothing for latecomers. Transient local keeps the last messages and hands them to a subscriber that joins later.',
      'The publisher offers and the subscriber asks. If a subscriber asks for more than is offered, they do not connect. Asking for less is fine. So a best effort subscriber can listen to a reliable publisher, but not the other way round.',
      'In MOOS, the database sends the last value to every new subscriber. In ROS 2 you have to ask for that, and both ends need it.',
      'This is a teaching version of the rule. On a real install, `ros2 topic info /depth --verbose` shows the settings at each end. The same classes come from `rclpy.qos`.',
    ],
    predict: {
      ask: 'The sensor publishes depth as BEST_EFFORT. A logger asks for RELIABLE. What does the logger get?',
      choices: [
        { text: 'Every depth, sent again if lost', why: 'The publisher has not offered to send anything again.' },
        { text: 'Most of the depths', why: 'That would happen if the logger also asked for best effort. Here they never connect.' },
        { text: 'Nothing', right: true, why: 'Yes. It asks for more than is offered. You may only see a warning in the log.' },
      ],
    },
    steps: [
      'Press Run. Two subscribers are started and neither hears anything. Read why for the depth.',
      'Write `compatible`. It should be False only when the subscriber asks for more than is offered.',
      'Change `depth_qos` so that it can connect to the sensor.',
      'Change `plan_qos` so that a pilot who joins late is given the plan. Submit.',
    ],
    hints: [
      'The settings do not have to be equal. Think about which mismatch is the bad one.',
      'There are two bad cases, one for reliability and one for durability. Return False for each, and True at the end.',
      '`if requested.reliability == ReliabilityPolicy.RELIABLE and offered.reliability == ReliabilityPolicy.BEST_EFFORT: return False`. Then do the same for durability.',
    ],
    cause: { text: 'If the plan still does not arrive, its subscriber is volatile, so it is not given old messages. For subscribers and their callbacks, go back to', lesson: 'masc-091' },
    gained: 'You can now look at two silent nodes and say whether their settings are the reason.',
    task: {
      kind: 'code',
      file: 'qos.py',
      extra,
      starter: py`# On a real install: from rclpy.qos import DurabilityPolicy, QoSProfile, ReliabilityPolicy
from ros_teaching import DurabilityPolicy, QoSProfile, ReliabilityPolicy


def compatible(offered, requested):
    """True if a publisher that offers one profile can connect to a subscriber that requests the other."""
    return (offered.reliability == requested.reliability
            and offered.durability == requested.durability)


# For a subscriber to /depth. The sensor publishes it as BEST_EFFORT and VOLATILE, many times a second.
depth_qos = QoSProfile(
    depth=5,
    reliability=ReliabilityPolicy.RELIABLE,
    durability=DurabilityPolicy.VOLATILE,
)

# For a subscriber to /plan. It is published once, as RELIABLE and TRANSIENT_LOCAL.
plan_qos = QoSProfile(
    depth=1,
    reliability=ReliabilityPolicy.RELIABLE,
    durability=DurabilityPolicy.VOLATILE,
)
`,
      solution: py`# On a real install: from rclpy.qos import DurabilityPolicy, QoSProfile, ReliabilityPolicy
from ros_teaching import DurabilityPolicy, QoSProfile, ReliabilityPolicy


def compatible(offered, requested):
    """True if a publisher that offers one profile can connect to a subscriber that requests the other."""
    if (requested.reliability == ReliabilityPolicy.RELIABLE
            and offered.reliability == ReliabilityPolicy.BEST_EFFORT):
        return False
    if (requested.durability == DurabilityPolicy.TRANSIENT_LOCAL
            and offered.durability == DurabilityPolicy.VOLATILE):
        return False
    return True


# For a subscriber to /depth. The sensor publishes it as BEST_EFFORT and VOLATILE, many times a second.
depth_qos = QoSProfile(
    depth=5,
    reliability=ReliabilityPolicy.BEST_EFFORT,
    durability=DurabilityPolicy.VOLATILE,
)

# For a subscriber to /plan. It is published once, as RELIABLE and TRANSIENT_LOCAL.
plan_qos = QoSProfile(
    depth=1,
    reliability=ReliabilityPolicy.RELIABLE,
    durability=DurabilityPolicy.TRANSIENT_LOCAL,
)
`,
      harness: py`import ros_teaching as ros
from ros_teaching import DurabilityPolicy, QoSProfile, ReliabilityPolicy
from check import *

student = load('qos.py')
compatible = student['compatible']
REL, BEST = ReliabilityPolicy.RELIABLE, ReliabilityPolicy.BEST_EFFORT
VOL, KEEP = DurabilityPolicy.VOLATILE, DurabilityPolicy.TRANSIENT_LOCAL


def made(reliability, durability, depth=10):
    return QoSProfile(depth=depth, reliability=reliability, durability=durability)


def depths(qos):
    """How many of 100 depths a logger hears, and any warning."""
    ros.reset()
    sensor, logger = ros.Node('depth_sensor'), ros.Node('logger')
    pub = sensor.create_publisher(ros.Depth, 'depth', made(BEST, VOL, 5))
    heard = []
    logger.create_subscription(ros.Depth, 'depth', heard.append, qos)
    sensor.create_timer(0.1, lambda: pub.publish(ros.Depth(depth=5.0)))
    ros.spin_for(10)
    return len(heard), ros.graph.warnings


def plan(qos):
    """What a pilot hears when it starts 5 s after the plan was published."""
    ros.reset()
    pub = ros.Node('planner').create_publisher(ros.String, 'plan', made(REL, KEEP, 1))
    pub.publish(ros.String(data='survey the reef'))
    ros.spin_for(5)
    heard = []
    ros.Node('pilot').create_subscription(ros.String, 'plan', lambda m: heard.append(m.data), qos)
    ros.spin_for(5)
    return heard


print('Teaching version of ROS 2 quality of service.')
got = attempt(lambda: depths(student['depth_qos']))
if isinstance(got, tuple):
    print(f'Logger heard {got[0]} of 100 depths.')
    for words in got[1]:
        print('  Warning,', words)
else:
    print(got)
print('The pilot started 5 s after the plan was sent, and heard', attempt(lambda: plan(student['plan_qos']) or 'nothing'))
if submitting():
    def rule(offered, requested):
        return attempt(lambda: compatible(made(*offered), made(*requested)))
    expect('The same settings connect', [rule((REL, VOL), (REL, VOL)), rule((BEST, KEEP), (BEST, KEEP))], [True, True], 'Equal settings always work.')
    expect('Asking for less is fine', [rule((REL, VOL), (BEST, VOL)), rule((REL, KEEP), (REL, VOL)), rule((REL, KEEP), (BEST, VOL))], [True, True, True], 'The subscriber may ask for less than the publisher offers.')
    expect('Reliable cannot listen to best effort', [rule((BEST, VOL), (REL, VOL)), rule((BEST, KEEP), (REL, KEEP))], [False, False], 'The subscriber asks for more reliability than is offered.')
    expect('Transient local cannot listen to volatile', [rule((REL, VOL), (REL, KEEP)), rule((BEST, VOL), (BEST, KEEP))], [False, False], 'The subscriber asks for more durability than is offered.')
    expect('One good setting does not hide a bad one', [rule((BEST, KEEP), (REL, VOL)), rule((REL, VOL), (BEST, KEEP))], [False, False], 'Check reliability and durability separately. Either one can stop the connection.')
    expect('The logger hears the depth', attempt(lambda: depths(student['depth_qos'])[0]), 100, 'The sensor offers BEST_EFFORT, so depth_qos must not ask for RELIABLE.', ' of 100')
    expect('The late pilot gets the plan', attempt(lambda: plan(student['plan_qos'])), ['survey the reef'], 'Ask for TRANSIENT_LOCAL, so the kept message is handed over.')
`,
    },
  },
  {
    id: 'masc-094',
    will: 'You’ll start two nodes from one launch file and set the sample period there, without editing the node.',
    matters: 'This matters because a dive you can start the same way twice is a dive you can compare.',
    minutes: '15–20',
    needs: ['masc-084', 'masc-088', 'masc-090'],
    success: 'The period in the launch file decides the rate, any other period works too, and leaving it out gives 0.5 s.',
    watch: 'What must the function inside a launch file be called?',
    after: 'The video builds an empty launch file and is about to add a node when the clip ends. In yours, the nodes are there and a setting does not reach one of them.',
    explain: [
      'A launch file starts several nodes with one command. In ROS 2 it is often Python. It must have a function called `generate_launch_description`, which returns a list of what to start.',
      'Each entry names a package and an executable. It can also carry parameters, which are settings for that node, such as `parameters=[{"sample_period": 0.2}]`.',
      'The node has to take part. First it declares the parameter with a default, as in `self.declare_parameter("sample_period", 0.5)`. Then it reads it with `self.get_parameter("sample_period").value`. Declaring is not enough, because the value does nothing until your code uses it.',
      'The two names must match exactly. If the launch file says period and the node declares sample_period, the setting is ignored and no one tells you.',
      'This matches the .moos file, where pAntler starts the programs and each ProcessConfig block holds settings.',
      'Here a teaching version reads your launch file. On a real install, type `ros2 launch nautilus_sensors nautilus.launch.py`. To see what the node is using, try `ros2 param get /depth_sampler sample_period`.',
    ],
    predict: {
      ask: 'The launch file sets period to 0.2. The node declares sample_period with a default of 0.5. What does it use?',
      choices: [
        { text: '0.2', why: 'That value was sent under a name the node does not know.' },
        { text: '0.5', right: true, why: 'Yes. The names differ, so the default stays, and nothing looks wrong.' },
        { text: 'Neither, because it refuses to start', why: 'An unknown parameter does not stop a node. That is why this mistake is hard to see.' },
      ],
    },
    steps: [
      'Press Run. The launch file asks for 0.2 s, but the depths are 0.5 s apart.',
      'In nautilus.launch.py, use the name that the node declares.',
      'Open depth_sampler.py. Give the timer the parameter’s value in place of 0.5.',
      'Submit. Other launch files are tried with your node, including one that sets nothing.',
    ],
    hints: [
      'There are two faults. Fixing only one changes nothing you can see.',
      'The timer in depth_sampler.py has a number typed into it.',
      '`parameters=[{"sample_period": 0.2}]` and `self.create_timer(self.get_parameter("sample_period").value, self.sample)`',
    ],
    cause: { text: 'If the rate never changes, the node is not reading the parameter. For settings that come from a mission file, go back to', lesson: 'masc-084' },
    gained: 'Nautilus’s ROS 2 programs now start together, with their settings in one place.',
    task: {
      kind: 'code',
      file: 'nautilus.launch.py',
      extra: {
        ...extra,
        'depth_logger.py': py`from ros_teaching import Depth, Node


class DepthLogger(Node):
    """Writes down when each depth arrives."""

    def __init__(self):
        super().__init__("depth_logger")
        self.heard = []   # [seconds, metres]
        self.create_subscription(Depth, "depth", self.on_depth, 10)

    def on_depth(self, msg):
        self.heard.append([self.get_clock().now().nanoseconds / 1e9, msg.depth])
`,
      },
      starter: py`# On a real install:
#   from launch import LaunchDescription
#   from launch_ros import actions
from ros_teaching import LaunchDescription, actions


def generate_launch_description():
    return LaunchDescription([
        actions.Node(
            package="nautilus_sensors",
            executable="depth_sampler",
            parameters=[{"period": 0.2}],
        ),
        actions.Node(
            package="nautilus_sensors",
            executable="depth_logger",
        ),
    ])
`,
      solution: py`# On a real install:
#   from launch import LaunchDescription
#   from launch_ros import actions
from ros_teaching import LaunchDescription, actions


def generate_launch_description():
    return LaunchDescription([
        actions.Node(
            package="nautilus_sensors",
            executable="depth_sampler",
            parameters=[{"sample_period": 0.2}],
        ),
        actions.Node(
            package="nautilus_sensors",
            executable="depth_logger",
        ),
    ])
`,
      others: [
        {
          file: 'depth_sampler.py',
          starter: py`from ros_teaching import Depth, Node


class DepthSampler(Node):
    """Publishes the depth once every sample_period seconds."""

    def __init__(self):
        super().__init__("depth_sampler")
        self.declare_parameter("sample_period", 0.5)
        self.publisher = self.create_publisher(Depth, "depth", 10)
        self.create_timer(0.5, self.sample)

    def sample(self):
        msg = Depth()
        msg.header.stamp = self.get_clock().now().to_msg()
        # A steady dive at 0.1 m/s stands in for the sensor.
        msg.depth = 0.1 * self.get_clock().now().nanoseconds / 1e9
        self.publisher.publish(msg)
`,
          solution: py`from ros_teaching import Depth, Node


class DepthSampler(Node):
    """Publishes the depth once every sample_period seconds."""

    def __init__(self):
        super().__init__("depth_sampler")
        self.declare_parameter("sample_period", 0.5)
        self.publisher = self.create_publisher(Depth, "depth", 10)
        self.create_timer(self.get_parameter("sample_period").value, self.sample)

    def sample(self):
        msg = Depth()
        msg.header.stamp = self.get_clock().now().to_msg()
        # A steady dive at 0.1 m/s stands in for the sensor.
        msg.depth = 0.1 * self.get_clock().now().nanoseconds / 1e9
        self.publisher.publish(msg)
`,
        },
      ],
      harness: py`import ros_teaching as ros
from check import *

describe = load('nautilus.launch.py').get('generate_launch_description')
executables = {
    ('nautilus_sensors', 'depth_sampler'): load('depth_sampler.py')['DepthSampler'],
    ('nautilus_sensors', 'depth_logger'): load('depth_logger.py')['DepthLogger'],
}


def launch(description, seconds=10):
    """Starts everything in a launch description. Returns the node names and what the logger heard."""
    ros.reset()
    nodes = ros.start(description(), executables)
    ros.spin_for(seconds)
    heard = [n.heard for n in nodes if hasattr(n, 'heard')]
    return [n.get_name() for n in nodes], heard[0] if heard else []


def other(parameters):
    """A launch file from the checker, used with your node."""
    return lambda: ros.LaunchDescription([
        ros.actions.Node(package='nautilus_sensors', executable='depth_logger'),
        ros.actions.Node(package='nautilus_sensors', executable='depth_sampler', parameters=parameters),
    ])


def gaps(heard):
    times = [h[0] for h in heard]
    return sorted({round(b - a, 6) for a, b in zip(times, times[1:])})


if not callable(describe):
    describe = lambda: (_ for _ in ()).throw(NameError('there is no function called generate_launch_description'))
got = attempt(lambda: launch(describe))
print('Teaching version of ros2 launch, on simulated time.')
if isinstance(got, tuple):
    print('Started:', ', '.join(got[0]))
    print(f'The logger heard {len(got[1])} depths in 10 s.')
    print('Seconds between them:', ', '.join(f'{g:g}' for g in gaps(got[1])) or 'none')
else:
    print(got)
if submitting():
    expect('Both nodes start', attempt(lambda: sorted(launch(describe)[0])), ['depth_logger', 'depth_sampler'], 'Keep both entries in the launch file.')
    expect('The launch file sets 0.2 s', attempt(lambda: gaps(launch(describe)[1])), [0.2], 'Use the name sample_period in the launch file, and read it in the node.')
    expect('The node follows another launch file', attempt(lambda: gaps(launch(other([{'sample_period': 1.25}]), 20)[1])), [1.25], 'Give create_timer the value from get_parameter.')
    expect('With no setting it uses 0.5 s', attempt(lambda: gaps(launch(other([]))[1])), [0.5], 'Keep 0.5 as the default in declare_parameter.')
    first, second = attempt(lambda: launch(describe)), attempt(lambda: launch(describe))
    check('The same launch gives the same dive', isinstance(first, tuple) and len(first[1]) > 0 and first == second, f'{len(first[1])} and {len(second[1])} depths' if isinstance(first, tuple) and isinstance(second, tuple) else str(first), 'Nothing should be left over from the first run.')
`,
    },
  },
  {
    id: 'masc-095',
    will: 'You’ll play a recorded dive back with its real timing, and measure how close the copy is.',
    matters: 'This matters because a replay that closes the gaps hides the fault you recorded it to find.',
    minutes: '15–20',
    needs: ['masc-041', 'masc-085', 'masc-091'],
    success: 'The replay keeps every gap, including a sensor dropout, and your measure shows when one does not.',
    watch: 'Why start a talker before recording? What data would you have if the publisher stayed silent?',
    after: 'A recorder can wait for a topic, but it cannot record messages that nobody publishes. Start by checking for a live depth stream, then compare the recording with the original.',
    explain: [
      'A bag is a recording of ROS 2 topics. It holds each message with its topic and the time it was recorded. It does the job of the .alog file in MOOS.',
      'To replay a bag, send each message again with the same waits between them. Nautilus’s bag starts at 100 s. If you start the replay at 0 s, a message recorded at 103.5 s is sent at 0 + 103.5 − 100 = 3.5 s.',
      'Measure from the first message in the whole bag, not the first of your topic. If depth began 2 s after heading, the replay should show that too.',
      'To compare two series, line up their first messages and look at how far apart the later ones are. The largest difference is the timing error.',
      'In a real bag, the stamp inside each message is not changed. A program that compares it with today’s clock will call the whole dive stale.',
      'Here a list of dictionaries stands in for a bag. On a real install you would record with `ros2 bag record /depth`, look inside with `ros2 bag info` and send it again with `ros2 bag play`, each followed by the name of the bag.',
    ],
    predict: {
      ask: 'The sensor is quiet from 103 s to 107 s. You replay the bag with one message every 0.5 s. What do you see?',
      choices: [
        { text: 'A gap of 4 s', why: 'An even replay never waits. It sends the next message straight away.' },
        { text: 'No gap, and a dive that ends 3.5 s early', right: true, why: 'Yes. Each depth is right and the timing is wrong, so the dropout has vanished.' },
        { text: 'A depth of 0 during the gap', why: 'Nothing was recorded in the gap, so there is nothing to send.' },
      ],
    },
    steps: [
      'Press Run. The original goes flat while the sensor is silent. The replayed line carries straight on and finishes early.',
      'In `replay`, work out the time of each message from the time in the bag.',
      'In `timing_error`, count both series from their own first message and return the largest difference.',
      'Submit. Other bags are replayed, including an empty one.',
    ],
    hints: [
      'The starter ignores `row["time"]`.',
      '`bag[0]["time"]` is when the recording began. You only reach that line when the bag has a message in it, if it is inside the loop.',
      '`start + row["time"] - bag[0]["time"]`. For the error, `abs((original[i][0] - original[0][0]) - (replayed[i][0] - replayed[0][0]))`.',
    ],
    cause: { text: 'If the gap is still missing, the times come from counting messages. For reading times out of a recording, go back to', lesson: 'masc-085' },
    gained: 'You can now bring a sensor fault back to your desk and test against it as often as you like.',
    task: {
      kind: 'code',
      file: 'replay.py',
      extra,
      plot: { x: 'Seconds', y: 'Depth, m', lines: ['Replayed', 'Original'] },
      starter: py`def replay(bag, topic, start):
    """Plays one topic again, beginning at start. Returns a list of [seconds, value].

    bag is a list of messages in time order. Each has a time, a topic and a value.
    """
    played = []
    for row in bag:
        if row["topic"] == topic:
            played.append([start + 0.5 * len(played), row["value"]])
    return played


def timing_error(original, replayed):
    """The largest difference in timing, in seconds, with both counted from their first message.

    Both are lists of [seconds, value] with the same number of messages.
    """
    return 0
`,
      solution: py`def replay(bag, topic, start):
    """Plays one topic again, beginning at start. Returns a list of [seconds, value].

    bag is a list of messages in time order. Each has a time, a topic and a value.
    """
    played = []
    for row in bag:
        if row["topic"] == topic:
            played.append([start + row["time"] - bag[0]["time"], row["value"]])
    return played


def timing_error(original, replayed):
    """The largest difference in timing, in seconds, with both counted from their first message.

    Both are lists of [seconds, value] with the same number of messages.
    """
    worst = 0
    for i in range(len(original)):
        before = original[i][0] - original[0][0]
        after = replayed[i][0] - replayed[0][0]
        worst = max(worst, abs(after - before))
    return worst
`,
      harness: py`import math
import ros_teaching as ros
from check import *

student = load('replay.py')
replay, timing_error = student['replay'], student['timing_error']


def record(begin, seconds, quiet, depth_from=0):
    """Records a teaching dive. The depth sensor is silent between the two times in quiet."""
    ros.reset()
    ros.spin_for(begin)
    bag = []
    node, recorder = ros.Node('sensors'), ros.Node('recorder')
    heading, depth = node.create_publisher(ros.Float64, 'heading', 10), node.create_publisher(ros.Float64, 'depth', 10)
    for topic in ('/heading', '/depth'):
        recorder.create_subscription(ros.Float64, topic, lambda m, topic=topic: bag.append({'time': ros.now(), 'topic': topic, 'value': m.data}), 10)

    def sample():
        t = ros.now() - begin
        heading.publish(ros.Float64(data=90.0))
        if t >= depth_from and not quiet[0] < t < quiet[1]:
            depth.publish(ros.Float64(data=round(6 - 6 * math.cos(t * math.pi / 10), 4)))
    sample()
    node.create_timer(0.5, sample)
    ros.spin_for(seconds)
    return bag


def series(bag, topic):
    return [[m['time'], m['value']] for m in bag if m['topic'] == topic]


def held(rows, when):
    """The last value at or before a time, as a listener would hold it."""
    past = [v for t, v in rows if t <= when]
    return past[-1] if past else 0


def rounded(rows):
    return [[round(t, 6), v] for t, v in rows]


dive = record(100, 12, (3, 7))
original = series(dive, '/depth')
played = attempt(lambda: rounded(replay(dive, '/depth', 0)))
print('A teaching bag, not a real one.')
print(f'{len(dive)} messages, {len(original)} of them depth. The sensor is silent from 103 s to 107 s.')
if isinstance(played, list) and len(played) == len(original):
    for (was, _), (t, v) in zip(original[5:9], played[5:9]):
        print(f'  recorded at {was:g} s, replayed at {t:g} s, {v} m')
    for i in range(49):
        row(i / 4, held(played, i / 4), held(original, 100 + i / 4))
    print('Your timing error:', attempt(lambda: timing_error(original, played)), 's')
    say(f'The original dive ends {original[-1][0] - 100:g} s after it starts. Your replay ends at {played[-1][0]:g} s.')
else:
    print('replay gave', played if isinstance(played, str) else f'{len(played)} messages')
if submitting():
    bag = record(40, 15, (5, 9.5))
    def times(rows):
        return attempt(lambda: [round(r[0], 6) for r in rows()])
    want = [round(t - 40 + 200, 6) for t, v in series(bag, '/depth')]
    got = times(lambda: replay(bag, '/depth', 200))
    check('A dropout is replayed as a gap', got == want, f'the last message is at {got[-1]:g} s, expected {want[-1]:g} s' if isinstance(got, list) and got else str(got), 'Use the time in the bag: start + row["time"] - bag[0]["time"].')
    expect('The values are not changed', attempt(lambda: [r[1] for r in replay(bag, '/depth', 0)] == [v for t, v in series(bag, '/depth')]), True, 'Send each value as it was recorded.')
    late = record(10, 6, (99, 99), depth_from=2)
    expect('A sensor that started late still starts late', attempt(lambda: round(replay(late, '/depth', 0)[0][0], 6)), 2, 'Count from the first message in the whole bag, bag[0].', ' s')
    expect('An empty bag gives an empty replay', attempt(lambda: replay([], '/depth', 0)), [], 'Only look at bag[0] inside the loop.')
    a = [[100, 1], [100.5, 2], [104, 3], [104.5, 4]]
    expect('A faithful copy has no error', attempt(lambda: timing_error(a, [[t - 93, v] for t, v in a])), 0, 'Count each series from its own first message.', ' s')
    expect('A closed gap is found', attempt(lambda: timing_error(a, [[0, 1], [0.5, 2], [1, 3], [1.5, 4]])), 3, 'Return the largest difference.', ' s')
    expect('A late message in the middle is found', attempt(lambda: timing_error(a, [[0, 1], [1.75, 2], [4, 3], [4.5, 4]])), 1.25, 'Check every message, not only the last, and use abs.', ' s')
    expect('Two empty series have no error', attempt(lambda: timing_error([], [])), 0, 'With nothing to compare, return 0.', ' s')
`,
    },
  },
  {
    id: 'masc-096',
    will: 'You’ll turn MOOS depths into the form ROS 2 uses and check that both systems saw the same dive.',
    matters: 'This matters because a bridge that gets a sign or a clock wrong gives two systems two different boats.',
    minutes: '20–30',
    needs: ['masc-085', 'masc-089', 'masc-095'],
    success: 'Heights and times from both systems agree, a lost message does not upset the comparison, and no command crosses over.',
    watch: 'He sends the take-off message from ROS 2. Which system is the drone running in?',
    after: 'The clip joins ROS 1 and ROS 2 with a ready-made bridge and sends a command across. You’ll join MOOS and ROS 2, write the conversion yourself, and let only measurements cross.',
    explain: [
      'A bridge is a program that copies messages from one system to another. Here you write the part that converts them, and then you check it.',
      'Three things change. In MOOS, NAV_DEPTH is metres down. Robots in ROS usually measure height, called z, which is metres up. So z = −depth, and 12 m deep is z = −12.',
      'Times in an .alog file are counted from when the log began. ROS 2 stamps are seconds on the computer’s clock. Add the start of the log to get from one to the other.',
      'Messages also get lost, so the tenth one on each side may not be the same one. Match them by time. Two readings within 0.1 s of each other are a pair.',
      'Only measurements cross. If a helm in MOOS and a controller in ROS 2 both send a heading, MOOSDB keeps whichever post came last, and a ROS 2 topic delivers both. Neither chooses a winner. Give each command one owner, and leave every DESIRED_ variable behind.',
      'This page has neither system in it. The two recordings are made by a small simulation. On a real boat you would compare an .alog file with a bag.',
    ],
    equation: ['z = -d', 'z is the height in metres, up from the surface. d is the depth in metres, down from it.'],
    predict: {
      ask: 'ROS 2 lost its third message. You compare the two lists by position. What do you find?',
      choices: [
        { text: 'Everything after it disagrees', right: true, why: 'Yes. From there on, each depth is compared with the next one, though both systems are right.' },
        { text: 'Only the third depth disagrees', why: 'That is the result when you match by time. By position, all the later ones move up one place.' },
        { text: 'No difference', why: 'While the boat is diving, neighbouring depths are not equal.' },
      ],
    },
    steps: [
      'Press Run. MOOS has the boat up in the air, and a command has crossed over.',
      'In `from_moos`, return None for every line except NAV_DEPTH. Then change the sign and add the start of the log.',
      'In `compare`, match by time. For each MOOS reading, look for a ROS 2 reading within 0.1 s.',
      'Submit. Another dive is compared, with messages lost on both sides.',
    ],
    hints: [
      '`line.split()` gives the time, the name, the source and the value. Lines that start with % are notes.',
      'In `compare`, put one loop inside the other. There is never more than one ROS 2 reading within 0.1 s.',
      '`if len(parts) < 4 or parts[1] != "NAV_DEPTH": return None`, then `return [log_start + float(parts[0]), -float(parts[3])]`. In the inner loop, `if abs(theirs[0] - ours[0]) <= 0.1:`',
    ],
    cause: { text: 'If no pairs are found, one clock still counts from the start of the log. For the layout of an .alog line, go back to', lesson: 'masc-085' },
    gained: 'Nautilus can now share its measurements with ROS 2 while one controller stays in charge.',
    task: {
      kind: 'code',
      file: 'bridge.py',
      extra,
      plot: { x: 'Seconds since the log began', y: 'Height, m', lines: ['From MOOS', 'From ROS 2'] },
      starter: py`def from_moos(line, log_start):
    """Turns one .alog line into [seconds on the computer's clock, height in metres].

    Only NAV_DEPTH crosses the bridge. Every other line gives None.
    """
    parts = line.split()
    if len(parts) < 4 or parts[0].startswith("%"):
        return None
    return [float(parts[0]), float(parts[3])]


def compare(moos, ros):
    """Compares two lists of [seconds, height]. Readings within 0.1 s are a pair.

    Returns the number of pairs and the largest difference in height between a pair.
    """
    pairs = 0
    worst = 0
    for i in range(min(len(moos), len(ros))):
        pairs += 1
        worst = max(worst, abs(moos[i][1] - ros[i][1]))
    return {"pairs": pairs, "worst": worst}
`,
      solution: py`def from_moos(line, log_start):
    """Turns one .alog line into [seconds on the computer's clock, height in metres].

    Only NAV_DEPTH crosses the bridge. Every other line gives None.
    """
    parts = line.split()
    if len(parts) < 4 or parts[1] != "NAV_DEPTH":
        return None
    return [log_start + float(parts[0]), -float(parts[3])]


def compare(moos, ros):
    """Compares two lists of [seconds, height]. Readings within 0.1 s are a pair.

    Returns the number of pairs and the largest difference in height between a pair.
    """
    pairs = 0
    worst = 0
    for ours in moos:
        for theirs in ros:
            if abs(theirs[0] - ours[0]) <= 0.1:
                pairs += 1
                worst = max(worst, abs(theirs[1] - ours[1]))
    return {"pairs": pairs, "worst": worst}
`,
      harness: py`import math
import ros_teaching as ros
from check import *

student = load('bridge.py')
from_moos, compare = student['from_moos'], student['compare']


def dive(log_start, seconds, deepest, moos_lost=(), ros_lost=()):
    """One simulated dive, seen by both systems. Returns .alog lines and a list of ROS 2 [seconds, z]."""
    lines = [f'%% LOGSTART {log_start}', '%% A teaching log. It did not come from MOOS.']
    heard = []
    ros.reset()
    ros.graph.now = round(log_start * 1e9)
    sensor, recorder = ros.Node('depth_sensor'), ros.Node('recorder')
    pub = sensor.create_publisher(ros.Float64, 'height', 10)
    recorder.create_subscription(ros.Float64, 'height', lambda m: heard.append([ros.now(), m.data]), 10)
    for i in range(seconds * 2 + 1):
        t = i / 2
        depth = round(deepest * (1 - math.cos(2 * math.pi * t / seconds)) / 2, 3)
        if i not in moos_lost:
            lines.append(f'{t + 0.02:<10.3f} NAV_DEPTH        uSimDepth  {depth}')
        if i % 6 == 3:
            lines.append(f'{t + 0.05:<10.3f} DESIRED_HEADING  pHelmIvP   90')
        if i not in ros_lost:
            pub.publish(ros.Float64(data=-depth))
        ros.spin_for(0.5)
    return lines, heard


def bridge(lines, log_start):
    out = [from_moos(line, log_start) for line in lines]
    return [r for r in out if r is not None]


lines, theirs = dive(5000, 20, 12, ros_lost=(6,))
ours = attempt(lambda: bridge(lines, 5000))
print('A simulated dive, seen by two teaching systems. Neither MOOS nor ROS 2 is running.')
for line in lines[:7]:
    print(' ', line)
if isinstance(ours, list):
    print('From MOOS: ', [[round(t, 2), h] for t, h in ours[2:6]])
    print('From ROS 2:', [[round(t, 2), h] for t, h in theirs[2:6]])
    got = attempt(lambda: compare(ours, theirs))
    print('Your comparison:', got)
    for line in lines:
        crossed = from_moos(line, 5000)
        if crossed is not None:
            seconds = float(line.split()[0])
            row(seconds, crossed[1], min(theirs, key=lambda r: abs(r[0] - 5000 - seconds))[1])
    say(f'MOOS gives {len(ours)} readings and ROS 2 gives {len(theirs)}. Once the bridge is right, the two lines lie on top of each other.')
else:
    print(ours)
if submitting():
    def one(line, log_start=1000):
        return attempt(lambda: from_moos(line, log_start))
    good = one('12.500     NAV_DEPTH        uSimDepth  30.25')
    expect('Depth down becomes height up', attempt(lambda: good[1]), -30.25, 'z is minus the depth.', ' m')
    expect('The time is on the computer’s clock', attempt(lambda: good[0]), 1012.5, 'Add log_start to the time in the line.', ' s')
    expect('No command crosses the bridge', [one('4.100      DESIRED_HEADING  pHelmIvP   90'), one('4.100      DESIRED_DEPTH    pHelmIvP   20')], [None, None], 'Return None unless the name is exactly NAV_DEPTH.')
    expect('Notes in the log are skipped', [one('%% LOGSTART 1000'), one('%% A note with several words in it'), one('')], [None, None, None], 'Return None when the second word is missing or is not NAV_DEPTH.')
    a = [[10.02, -1], [10.52, -2], [11.02, -3], [11.52, -4]]
    expect('A lost message does not upset the match', attempt(lambda: compare(a, [[10, -1], [11, -3], [11.5, -4]])), {'pairs': 3, 'worst': 0}, 'Match by time, not by position.')
    expect('A real difference is found', attempt(lambda: compare(a, [[10, -1], [10.5, -2.75], [11, -3]])), {'pairs': 3, 'worst': 0.75}, 'Keep the largest difference among the pairs.')
    expect('Recordings that do not overlap have no pairs', attempt(lambda: compare(a, [[500, -1], [500.5, -2]])), {'pairs': 0, 'worst': 0}, 'Only readings within 0.1 s are a pair.')
    log, heard = dive(7000, 30, 45, moos_lost=(5, 20), ros_lost=(11, 12, 40))
    expect('A whole new dive agrees', attempt(lambda: compare(bridge(log, 7000), heard)), {'pairs': 56, 'worst': 0}, 'Both parts have to be right for this one.')
`,
    },
  },
]
