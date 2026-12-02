"""Smallest useful example for scripts/flowgen.py.

Run:  python3 scripts/example_flow_diagram.py
Then paste the printed <svg> into a page, with a blank line before and after it.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from flowgen import Diagram

d = Diagram(620, 200, 12, "A request travels from a client through a gateway to a service and back")
d.node("c", 10, 60, 120, 70, "Client", ("browser",), "#f0f0f0", "#999")
d.node("g", 250, 60, 120, 70, "Gateway", ("auth, limits",), "#e8f0fe", "#4a6fa5")
d.node("s", 490, 60, 120, 70, "Service", ("your code",), "#e6f4ea", "#3f8f5a")
d.link([(130, 95), (250, 95)])
d.link([(370, 95), (490, 95)])

speed = 100  # pixels per second
t = d.packet([(70, 95), (310, 95)], 0.5, speed, "#d9534f", "request", {0: "c", 1: "g"})
d.caption(310, 180, 0.5, t, "1. The client sends a request to the gateway")
t2 = d.packet([(310, 95), (550, 95)], t, speed, "#d9534f", "", {1: "s"})
d.caption(310, 180, t, t2, "2. The gateway checks it and forwards it to the service")
t3 = d.packet([(550, 95), (550, 40), (70, 40), (70, 60)], t2 + 0.5, speed, "#2e9b5f", "response", {3: "c"})
d.caption(310, 180, t2 + 0.5, t3, "3. The response returns to the client")

print(d.render())
