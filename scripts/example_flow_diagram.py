"""Smallest useful example for scripts/flowgen.py (concurrent "stream" mode).

Run:  python3 scripts/example_flow_diagram.py
Then paste the printed <svg> into a page, with a blank line before and after it.

Several flows run at once, each in its own color. For an ordered, one-packet-at-a-time
story, use d.packet(...) and d.caption(...) instead (see the docstring in flowgen.py).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from flowgen import Diagram

RED, GREEN, ORANGE = "#d9534f", "#2e9b5f", "#e08a1e"

d = Diagram(620, 250, 10, "Requests, responses and rejected requests moving between a client, a gateway and a service at once")
d.node("c", 10, 70, 120, 70, "Client", ("browser",), "#f0f0f0", "#999")
d.node("g", 250, 70, 120, 70, "Gateway", ("auth, limits",), "#e8f0fe", "#4a6fa5")
d.node("s", 490, 70, 120, 70, "Service", ("your code",), "#e6f4ea", "#3f8f5a")
d.link([(130, 105), (250, 105)])
d.link([(370, 105), (490, 105)])

speed = 100  # pixels per second
# waypoint index -> node key: the node rings in the flow's color when a packet arrives
d.stream([(70, 95), (310, 95), (550, 95)], speed, RED, [(0, "request"), (1, "forwarded")], 3, 0.8, 0.0, {1: "g", 2: "s"})
d.stream([(550, 120), (310, 120), (70, 120)], speed, GREEN, [(0, "response")], 3, 0.8, 1.0, {2: "c"})
d.stream([(70, 150), (310, 150), (310, 190), (70, 190), (70, 140)], speed, ORANGE, [(0, "no tokens"), (2, "429")], 2, 1.2, 0.5, {})
d.legend(310, 235, [(RED, "request"), (GREEN, "response"), (ORANGE, "rejected by the gateway")])

print(d.render())
