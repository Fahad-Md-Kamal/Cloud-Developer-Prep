---
title: "The OS Kernel: System Calls, Scheduling, Virtual Memory, Interrupts & Boot"
---

# The OS Kernel: System Calls, Scheduling, Virtual Memory, Interrupts & Boot

The kernel is the one program that shares the computer's hardware safely
among every other program. This page explains what it is, how it keeps
hundreds of programs from stepping on each other, and how data actually
moves from a disk to your screen. It picks up where
[Computer Architecture & How a CPU Actually Processes Instructions](computer-and-cpu-architecture.md)
leaves off: the CPU runs instructions, and the kernel decides *whose*
instructions run, and what they may touch. The memory costs behind it are in
[Big-O & the Hardware Underneath It](../../dsa/big-o-and-memory-hardware.md).

## 1. "What is a kernel, and why does a computer need one?"

**Answer:** The kernel is the core of the operating system (OS). It sits
between your programs and the hardware, and it is the only code with full
control of the machine.

- **The problem it solves:** without it, every program would have to know
  how to talk to every kind of disk and network card, would fight others for
  the CPU and memory, and one bug could crash the whole machine or read
  another program's data.
- **Its three main jobs:**
    - **Share the CPU:** decide which program runs, and for how long.
    - **Share memory:** give each program its own private memory and stop it
      from touching anyone else's.
    - **Control devices:** talk to disks, networks, keyboards and screens
      through *drivers*, and offer one simple interface on top (files,
      sockets).
- **Kernel, OS, shell, and libraries are different things:**

| Part | What it is |
|---|---|
| **Kernel** | The core program, always in memory, with full hardware access |
| **Operating system** | The kernel plus system programs: shell, init, tools, libraries |
| **Shell** | A program that lets you type commands (`bash`, `zsh`, PowerShell) |
| **C library (libc)** | A library that wraps kernel requests into normal function calls |
| **Distribution** | A packaged OS built around a kernel (Ubuntu, Debian) |

- **"Linux" strictly means the kernel.** Ubuntu and Debian are
  distributions that combine the Linux kernel with other software. Android
  also uses the Linux kernel.
- **Kernel designs:**

| Design | Idea | Examples |
|---|---|---|
| **Monolithic** | Most services (file systems, drivers, networking) run inside the kernel. Fast, but a bug in any part can crash everything | Linux (with loadable modules) |
| **Microkernel** | The kernel does only the basics. Drivers and services run as separate programs. Safer, with more message passing | QNX, seL4, MINIX |
| **Hybrid** | A mix of the two | Windows NT, macOS (XNU) |

## 2. "How does a program use the kernel? User mode and system calls"

<svg viewBox="0 0 900 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of a system call: a program asks the kernel to read a file, the kernel asks the disk, the disk interrupts when ready, and the data returns to the program" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<rect x="6" y="36" width="270" height="290" rx="10" fill="#eef4ff" stroke="#4a6fa5"/>
<rect x="300" y="36" width="320" height="290" rx="10" fill="#fdf0ec" stroke="#d9534f"/>
<rect x="644" y="36" width="250" height="290" rx="10" fill="#f4f4f4" stroke="#999"/>
<circle cx="126.2" cy="348" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="283.4" cy="348" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="459.08" cy="348" r="6" fill="#2e9b5f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="585.48" cy="348" r="6" fill="#8e44ad" stroke="#ffffff" stroke-width="1.5"/>
<path d="M130 146 L130 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M230 228 L320 102" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M385 124 L385 150" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M450 175 L470 175" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M385 200 L385 230" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M600 252 L680 190" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M130 118 L130 228 L460 102 L385 175 L460 252 L775 178" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 195 L480 262" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M480 240 L535 175 L470 112 L150 232 L150 118" fill="none" stroke="#2e9b5f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M775 90 L500 100" fill="none" stroke="#8e44ad" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="30" y="90" width="200" height="56" rx="8" fill="#ffffff" stroke="#4a6fa5"/>
<text x="130" y="113.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Your program</text>
<text x="130" y="130.5" text-anchor="middle" font-size="11" fill="#1a1a1a">data = f.read()</text>
<rect x="30" y="200" width="200" height="56" rx="8" fill="#ffffff" stroke="#4a6fa5"/>
<text x="130" y="223.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">C library (libc)</text>
<text x="130" y="240.5" text-anchor="middle" font-size="11" fill="#1a1a1a">read() wrapper</text>
<rect x="320" y="80" width="280" height="44" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="460" y="106" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">System call interface</text>
<rect x="320" y="150" width="130" height="50" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="385" y="179" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">File system</text>
<rect x="470" y="150" width="130" height="50" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="535" y="179" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Page cache</text>
<rect x="320" y="230" width="280" height="44" rx="8" fill="#ffffff" stroke="#d9534f"/>
<text x="460" y="256" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Disk driver</text>
<rect x="680" y="150" width="190" height="56" rx="8" fill="#ffffff" stroke="#555"/>
<text x="775" y="173.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Disk / SSD</text>
<text x="775" y="190.5" text-anchor="middle" font-size="11" fill="#1a1a1a">stores the file</text>
<rect x="680" y="80" width="190" height="50" rx="8" fill="#ffffff" stroke="#555"/>
<text x="775" y="109" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">CPU + timer</text>
<text x="141" y="58" text-anchor="middle" font-size="12" font-weight="bold" fill="#3730a3">USER MODE (restricted)</text>
<text x="460" y="58" text-anchor="middle" font-size="12" font-weight="bold" fill="#a02622">KERNEL MODE (full access)</text>
<text x="769" y="58" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">HARDWARE</text>
<text x="136.2" y="352" text-anchor="start" font-size="11" fill="#1a1a1a">system call going in</text>
<text x="293.4" y="352" text-anchor="start" font-size="11" fill="#1a1a1a">interrupt from the disk</text>
<text x="469.08" y="352" text-anchor="start" font-size="11" fill="#1a1a1a">result returned</text>
<text x="595.48" y="352" text-anchor="start" font-size="11" fill="#1a1a1a">timer interrupt (scheduler)</text>
<text x="450" y="378" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">The program never touches the disk. It asks, the kernel does it, then returns.</text>
<rect x="27" y="197" width="206" height="62" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1525;0.1885;0.2965;0.3325;1" dur="5.557s" repeatCount="indefinite"/></rect>
<rect x="317" y="77" width="286" height="50" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7579;0.7939;0.9019;0.9379;1" dur="5.557s" repeatCount="indefinite"/></rect>
<rect x="317" y="147" width="136" height="56" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.9373;0.9733;0.9733;1;1;1;1;1;1" dur="5.557s" repeatCount="indefinite"/></rect>
<rect x="317" y="227" width="286" height="50" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1215;0.1575;0.2655;0.3015;1" dur="5.557s" repeatCount="indefinite"/></rect>
<rect x="677" y="147" width="196" height="62" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6761;0.7121;0.82;0.856;1" dur="5.557s" repeatCount="indefinite"/></rect>
<rect x="315" y="225" width="290" height="54" rx="11" fill="none" stroke="#2f6fdd" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5043;0.583;0.8191;0.8979;1" dur="2.5405s" repeatCount="indefinite"/></rect>
<rect x="467" y="147" width="136" height="56" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5421;0.5933;0.7468;0.798;1" dur="3.9068s" repeatCount="indefinite"/></rect>
<rect x="27" y="87" width="206" height="62" rx="10" fill="none" stroke="#2e9b5f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0.8738;0.925;0.9488;1;1;1;1;1;1" dur="3.9068s" repeatCount="indefinite"/></rect>
<rect x="315" y="75" width="290" height="54" rx="11" fill="none" stroke="#8e44ad" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4236;0.4648;0.5883;0.6294;1" dur="4.8576s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="11.1139s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.856;1" path="M130 118 L130 228 L460 102 L385 175 L460 252 L775 178"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0225;0.8335;0.856;1" dur="11.1139s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.009;0.388;0.397;1" dur="11.1139s" repeatCount="indefinite"/>read(fd, buf, n)</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.397;0.406;0.4776;0.4866;1" dur="11.1139s" repeatCount="indefinite"/>now in kernel mode</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4866;0.4956;0.847;0.856;1" dur="11.1139s" repeatCount="indefinite"/>which disk block?</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.856;0.856;0.856;0.856;1" dur="11.1139s" repeatCount="indefinite"/>read block 812</text></g>
<g opacity="0"><animateMotion dur="11.1139s" begin="-5.557s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.856;1" path="M130 118 L130 228 L460 102 L385 175 L460 252 L775 178"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0225;0.8335;0.856;1" dur="11.1139s" begin="-5.557s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="5.0811s" begin="-1.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.567;1" path="M775 195 L480 262"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0454;0.5217;0.567;1" dur="5.0811s" begin="-1.4s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0197;0.5473;0.567;1" dur="5.0811s" repeatCount="indefinite"/>interrupt: data ready (DMA)</text></g>
<g opacity="0"><animateMotion dur="5.0811s" begin="-3.9405s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.567;1" path="M775 195 L480 262"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0454;0.5217;0.567;1" dur="5.0811s" begin="-3.9405s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="7.8136s" begin="-2.4s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7696;1" path="M480 240 L535 175 L470 112 L150 232 L150 118"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.032;0.7376;0.7696;1" dur="7.8136s" begin="-2.4s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0128;0.2013;0.2141;1" dur="7.8136s" repeatCount="indefinite"/>block into the page cache</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2141;0.2269;0.6179;0.6307;1" dur="7.8136s" repeatCount="indefinite"/>copy to your buffer</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-2.4s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6307;0.6435;0.7568;0.7696;1" dur="7.8136s" repeatCount="indefinite"/>return to user mode</text></g>
<g opacity="0"><animateMotion dur="7.8136s" begin="-6.3068s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7696;1" path="M480 240 L535 175 L470 112 L150 232 L150 118"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.032;0.7376;0.7696;1" dur="7.8136s" begin="-6.3068s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="4.8576s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.6294;1" path="M775 90 L500 100"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0504;0.5791;0.6294;1" dur="4.8576s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#8e44ad" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0206;0.6089;0.6294;1" dur="4.8576s" repeatCount="indefinite"/>timer tick: may switch process</text></g>
</svg>

**Answer:** The CPU has two privilege levels. Programs run in the
restricted one. To do anything real, they ask the kernel with a *system
call*.

- **User mode:** your program runs here. It cannot touch hardware, change
  the memory map, or read other programs' memory. If it tries, the CPU stops
  it.
- **Kernel mode:** the kernel runs here, with full access. The CPU
  enforces the split in hardware (on x86 these are called *rings*: ring 3
  for programs, ring 0 for the kernel).
- **A system call (syscall)** is the controlled doorway between them.
  Examples: `open`, `read`, `write`, `fork`, `mmap`, `socket`.
- **What happens on `data = f.read()` in Python:**
    1. Python calls the C library's `read()`.
    2. The library runs a special CPU instruction (`syscall` on x86-64).
       The CPU switches to kernel mode and jumps to a fixed kernel entry
       point. The program cannot choose where.
    3. The kernel checks the request (is this file descriptor yours? may you
       read it?), looks in its **page cache** for the data, and if it is not
       there, asks the **disk driver** to fetch it.
    4. The disk copies the data into memory (**DMA**, Direct Memory Access,
       without the CPU copying each byte) and raises an **interrupt**.
    5. The kernel copies the data to your buffer, switches back to user mode,
       and `read()` returns.
- **Why this design:** programs stay isolated and safe, and the kernel can
  validate every request. The cost is that a system call is slower than a
  normal function call (a mode switch and checks), and far cheaper than the
  disk read it may cause.
- **Seeing it:** `strace python script.py` lists every system call a program
  makes. It is one of the most useful debugging tools on Linux.
- **File descriptors:** the number `read()` takes. The kernel keeps a table
  per process mapping small numbers to open files, sockets and pipes. 0, 1
  and 2 are standard input, output and error. "Everything is a file" is the
  Unix idea of giving all of these one interface.
- **A crash in your app does not crash the computer** because the app is just
  a restricted process. A bug *inside* the kernel or a driver can. That is
  what a "kernel panic" or a blue screen is.

## 3. "How can hundreds of programs run on a few CPU cores?"

<svg viewBox="0 0 860 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the kernel scheduler: three processes share one CPU core in time slices, one blocks waiting for the disk and the core runs another, then the disk interrupt makes it ready again" style="width:100%;max-width:860px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<text x="150" y="48" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">CPU core 1</text>
<text x="150" y="62" text-anchor="end" font-size="10" fill="#555">who is running</text>
<rect x="160" y="30" width="95.1429" height="40" rx="4" fill="#dbe7ff" stroke="#4a6fa5"/>
<text x="207.5714" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">A</text>
<rect x="257.1429" y="30" width="95.1429" height="40" rx="4" fill="#fde8c8" stroke="#e08a1e"/>
<text x="304.7143" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">B</text>
<rect x="354.2857" y="30" width="46.5714" height="40" rx="4" fill="#dbe7ff" stroke="#4a6fa5"/>
<text x="377.5714" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">A</text>
<rect x="402.8571" y="30" width="95.1429" height="40" rx="4" fill="#d4f3f7" stroke="#17a2b8"/>
<text x="450.4286" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">C</text>
<rect x="500" y="30" width="95.1429" height="40" rx="4" fill="#fde8c8" stroke="#e08a1e"/>
<text x="547.5714" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">B</text>
<rect x="597.1429" y="30" width="95.1429" height="40" rx="4" fill="#d4f3f7" stroke="#17a2b8"/>
<text x="644.7143" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">C</text>
<rect x="694.2857" y="30" width="95.1429" height="40" rx="4" fill="#dbe7ff" stroke="#4a6fa5"/>
<text x="741.8571" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">A</text>
<rect x="791.4286" y="30" width="46.5714" height="40" rx="4" fill="#fde8c8" stroke="#e08a1e"/>
<text x="814.7143" y="54" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">B</text>
<text x="150" y="118" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Process A</text>
<text x="150" y="132" text-anchor="end" font-size="10" fill="#555">state</text>
<rect x="160" y="100" width="95.1429" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="207.5714" y="121" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">running</text>
<rect x="257.1429" y="100" width="95.1429" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="304.7143" y="121" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<rect x="354.2857" y="100" width="46.5714" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<rect x="402.8571" y="100" width="240.8571" height="34" rx="4" fill="#f3e8fa" stroke="#8e44ad"/>
<text x="523.2857" y="121" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">waiting for disk</text>
<rect x="645.7143" y="100" width="46.5714" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<rect x="694.2857" y="100" width="95.1429" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="741.8571" y="121" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">running</text>
<rect x="791.4286" y="100" width="46.5714" height="34" rx="4" fill="#eeeeee" stroke="#999"/>
<text x="150" y="168" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Process B</text>
<text x="150" y="182" text-anchor="end" font-size="10" fill="#555">state</text>
<rect x="160" y="150" width="95.1429" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="207.5714" y="171" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<rect x="257.1429" y="150" width="95.1429" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="304.7143" y="171" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">running</text>
<rect x="354.2857" y="150" width="143.7143" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="426.1429" y="171" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<rect x="500" y="150" width="95.1429" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="547.5714" y="171" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">running</text>
<rect x="597.1429" y="150" width="192.2857" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="693.2857" y="171" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<rect x="791.4286" y="150" width="46.5714" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="150" y="218" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Process C</text>
<text x="150" y="232" text-anchor="end" font-size="10" fill="#555">state</text>
<rect x="160" y="200" width="240.8571" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="280.4286" y="221" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<rect x="402.8571" y="200" width="95.1429" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="450.4286" y="221" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">running</text>
<rect x="500" y="200" width="95.1429" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="547.5714" y="221" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<rect x="597.1429" y="200" width="95.1429" height="34" rx="4" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="644.7143" y="221" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">running</text>
<rect x="694.2857" y="200" width="143.7143" height="34" rx="4" fill="#fff4e0" stroke="#b9822f"/>
<text x="766.1429" y="221" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a">ready</text>
<text x="150" y="268" text-anchor="end" font-size="12" font-weight="bold" fill="#1a1a1a">Disk</text>
<text x="150" y="282" text-anchor="end" font-size="10" fill="#555">busy for A</text>
<rect x="402.8571" y="250" width="240.8571" height="34" rx="4" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="523.2857" y="271" text-anchor="middle" font-size="11" font-weight="bold" fill="#1a1a1a">reading A's file</text>
<text x="645.7143" y="302" text-anchor="middle" font-size="11" font-weight="bold" fill="#8e44ad">interrupt: data ready</text>
<line x1="644.7143" y1="286" x2="644.7143" y2="292" stroke="#8e44ad" stroke-width="2"/>
<text x="402.8571" y="302" text-anchor="middle" font-size="11" font-weight="bold" fill="#8e44ad">A calls read()</text>
<line x1="401.8571" y1="286" x2="401.8571" y2="292" stroke="#8e44ad" stroke-width="2"/>
<line x1="160" y1="20" x2="160" y2="288" stroke="#d9534f" stroke-width="3"><animateTransform attributeName="transform" type="translate" values="0,0;680,0;680,0" keyTimes="0;0.92;1" dur="16s" repeatCount="indefinite"/></line>
<text x="500" y="362" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a">While A waits for the disk, the kernel runs B and C. The CPU never sits idle.</text>
<text x="500" y="384" text-anchor="middle" font-size="11" fill="#555">A timer interrupt ends each time slice. Each switch saves one process and loads another (a context switch).</text>
</svg>

**Answer:** The kernel's scheduler gives each program a short turn on a
core, then switches to another, so quickly that they all seem to run at
once.

- **Process:** a running program, with its own memory and open files.
  **Thread:** one path of execution inside a process. Threads of one process
  share its memory. The scheduler schedules threads. (Linux treats both as
  "tasks".)
- **Preemptive scheduling:** a hardware **timer interrupt** fires many times
  a second. The kernel gets control, saves the running thread's state
  (registers, position), picks another, and loads its state. This is a
  **context switch**. The program cannot refuse.
- **Thread states:**

| State | Meaning |
|---|---|
| **Running** | On a CPU core right now |
| **Ready** | Wants to run, waiting for a turn |
| **Waiting (blocked)** | Cannot continue until something happens (disk read, network data, a lock, a timer) |

- **Blocking is the key idea.** When a thread asks for a disk read, the
  kernel marks it *waiting* and runs someone else (the diagram shows B and C
  running while A waits). When the disk finishes, an interrupt makes A
  *ready* again. The CPU never idles while there is work.
- **Cost of switching:** saving and loading state takes time, and the new
  thread finds the CPU caches full of the old thread's data. Thousands of
  busy threads can spend more time switching than working.
- **Priorities and fairness:** the scheduler favors interactive and
  important work (the `nice` value, real-time classes). Linux's default
  scheduler has changed over the years (CFS for a long time, a newer design
  in recent kernels). The goal is fair shares with low delay.
- **Multi-core:** each core runs its own thread at the same time. The
  scheduler spreads threads across cores. See
  [Multi-core hardware](computer-and-cpu-architecture.md).
- **Why this matters for your code:**
    - **Threads and processes in Python:** they are real kernel threads
      scheduled this way. See
      [Threads: From threading.Thread to a Real OS Thread](../../python/language-fundamentals/pythons-execution-model.md#threads-from-threadingthread-to-a-real-os-thread)
      and [Threading & the GIL](../../python/concurrency/threading-and-the-gil.md).
    - **`asyncio`** avoids kernel thread switches by running many tasks on
      one thread, using the kernel only to say "wake me when this socket has
      data" (`epoll`). See
      [AsyncIO Internals](../../python/concurrency/asyncio-internals.md).

## 4. "How does the kernel manage memory? Virtual memory"

<svg viewBox="0 10 900 390" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of virtual memory: two processes use the same virtual address but the MMU maps them to different physical memory, and a page that is not in memory causes a page fault the kernel fixes from disk" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<circle cx="127.8" cy="366" r="6" fill="#d9534f" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="321.96" cy="366" r="6" fill="#2f6fdd" stroke="#ffffff" stroke-width="1.5"/>
<circle cx="546.92" cy="366" r="6" fill="#e08a1e" stroke="#ffffff" stroke-width="1.5"/>
<path d="M170 92 L270 160" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M170 192 L270 185" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M170 292 L270 215" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M460 175 L600 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M365 220 L365 270" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M460 300 L600 300" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M695 270 L695 200" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 92 L365 160 L695 112" fill="none" stroke="#d9534f" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 192 L365 190 L695 150" fill="none" stroke="#2f6fdd" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M90 292 L365 205 L365 300 L695 300 L695 200" fill="none" stroke="#e08a1e" stroke-width="2" stroke-opacity="0.4" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="60" width="160" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="90" y="87.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Process A</text>
<text x="90" y="104.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads address 0x1000</text>
<rect x="10" y="160" width="160" height="64" rx="8" fill="#fff4e0" stroke="#b9822f"/>
<text x="90" y="187.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Process B</text>
<text x="90" y="204.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads address 0x1000</text>
<rect x="10" y="260" width="160" height="64" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="90" y="287.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Process A (again)</text>
<text x="90" y="304.5" text-anchor="middle" font-size="11" fill="#1a1a1a">reads address 0x9000</text>
<rect x="270" y="130" width="190" height="90" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="365" y="162" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">MMU + page tables</text>
<text x="365" y="179" text-anchor="middle" font-size="11" fill="#1a1a1a">translates virtual</text>
<text x="365" y="196" text-anchor="middle" font-size="11" fill="#1a1a1a">to physical addresses</text>
<rect x="270" y="270" width="190" height="60" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="365" y="295.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Kernel</text>
<text x="365" y="312.5" text-anchor="middle" font-size="11" fill="#1a1a1a">page-fault handler</text>
<rect x="600" y="60" width="190" height="140" rx="8" fill="#ffffff" stroke="#555"/>
<text x="695" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">RAM (physical frames)</text>
<text x="695" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">frame 3: B's data</text>
<text x="695" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">frame 7: A's data</text>
<rect x="600" y="270" width="190" height="60" rx="8" fill="#f4f4f4" stroke="#999"/>
<text x="695" y="295.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Disk (swap or file)</text>
<text x="695" y="312.5" text-anchor="middle" font-size="11" fill="#1a1a1a">page not in RAM</text>
<text x="137.8" y="370" text-anchor="start" font-size="11" fill="#1a1a1a">process A reads its memory</text>
<text x="331.96" y="370" text-anchor="start" font-size="11" fill="#1a1a1a">process B, same virtual address</text>
<text x="556.92" y="370" text-anchor="start" font-size="11" fill="#1a1a1a">page fault: kernel loads the page</text>
<text x="450" y="394" text-anchor="middle" font-size="12" font-weight="bold" fill="#555">Same address, different data: the page tables are private to each process.</text>
<rect x="267" y="127" width="196" height="96" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6979;0.7567;0.933;0.9917;1" dur="3.4034s" repeatCount="indefinite"/></rect>
<rect x="597" y="57" width="196" height="146" rx="10" fill="none" stroke="#d9534f" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.5887;0.6474;0.8237;0.8825;1" dur="3.4034s" repeatCount="indefinite"/></rect>
<rect x="265" y="125" width="200" height="100" rx="11" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.175;0.2176;0.3453;0.3879;1" dur="4.6974s" repeatCount="indefinite"/></rect>
<rect x="267" y="267" width="196" height="66" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3589;0.4014;0.5292;0.5718;1" dur="4.6974s" repeatCount="indefinite"/></rect>
<rect x="597" y="267" width="196" height="66" rx="10" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0;0" keyTimes="0;0;0.0426;0.1678;0.2104;0.9975;1;1;1;1" dur="4.6974s" repeatCount="indefinite"/></rect>
<rect x="595" y="55" width="200" height="150" rx="11" fill="none" stroke="#e08a1e" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.191;0.2336;0.3614;0.4039;1" dur="4.6974s" repeatCount="indefinite"/></rect>
<g opacity="0"><animateMotion dur="6.8069s" begin="-0s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8237;1" path="M90 92 L365 160 L695 112"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0367;0.787;0.8237;1" dur="6.8069s" begin="-0s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0147;0.3636;0.3783;1" dur="6.8069s" repeatCount="indefinite"/>A: 0x1000</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3783;0.393;0.809;0.8237;1" dur="6.8069s" repeatCount="indefinite"/>-&gt; frame 7</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8237;0.8237;0.8237;0.8237;1" dur="6.8069s" repeatCount="indefinite"/>A's own data</text></g>
<g opacity="0"><animateMotion dur="6.8069s" begin="-3.4034s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8237;1" path="M90 92 L365 160 L695 112"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0367;0.787;0.8237;1" dur="6.8069s" begin="-3.4034s" repeatCount="indefinite"/><circle r="7" fill="#d9534f" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="6.722s" begin="-0.8s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8215;1" path="M90 192 L365 190 L695 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0372;0.7843;0.8215;1" dur="6.722s" begin="-0.8s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0149;0.357;0.3719;1" dur="6.722s" repeatCount="indefinite"/>B: 0x1000</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3719;0.3868;0.8066;0.8215;1" dur="6.722s" repeatCount="indefinite"/>-&gt; frame 3</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-0.8s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.8215;0.8215;0.8215;0.8215;1" dur="6.722s" repeatCount="indefinite"/>B's own data</text></g>
<g opacity="0"><animateMotion dur="6.722s" begin="-4.161s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8215;1" path="M90 192 L365 190 L695 150"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0372;0.7843;0.8215;1" dur="6.722s" begin="-4.161s" repeatCount="indefinite"/><circle r="7" fill="#2f6fdd" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="9.3949s" begin="-1.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7871;1" path="M90 292 L365 205 L365 300 L695 300 L695 200"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0266;0.7605;0.7871;1" dur="9.3949s" begin="-1.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0;0.0106;0.2685;0.2791;1" dur="9.3949s" repeatCount="indefinite"/>A: 0x9000</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2791;0.2897;0.3604;0.371;1" dur="9.3949s" repeatCount="indefinite"/>not in RAM: page fault</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.371;0.3817;0.6797;0.6904;1" dur="9.3949s" repeatCount="indefinite"/>kernel steps in</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6904;0.701;0.7765;0.7871;1" dur="9.3949s" repeatCount="indefinite"/>read the page from disk</text><text y="-13" text-anchor="middle" font-size="10" font-weight="bold" fill="#1a1a1a" stroke="#ffffff" stroke-width="3" paint-order="stroke" opacity="0"><animate begin="-1.6s" attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.7871;0.7871;0.7871;0.7871;1" dur="9.3949s" repeatCount="indefinite"/>loaded; retry works</text></g>
<g opacity="0"><animateMotion dur="9.3949s" begin="-6.2974s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.7871;1" path="M90 292 L365 205 L365 300 L695 300 L695 200"/><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.0266;0.7605;0.7871;1" dur="9.3949s" begin="-6.2974s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** Every process gets its own *virtual* address space. The CPU's
MMU translates those to real RAM addresses using tables the kernel controls.

- **The idea:** a program thinks it owns a huge, private block of memory
  starting at address 0. Two programs can both use address `0x1000` and see
  different data.
- **How:** memory is cut into **pages** (commonly 4 KiB). Each process has a
  **page table** mapping its virtual pages to physical **frames** in RAM.
  The **MMU** (Memory Management Unit, part of the CPU) translates every
  address, using a small cache of recent translations called the **TLB**.
- **What this gives you:**
    - **Isolation:** your page table simply does not contain other
      processes' memory, so they are unreachable.
    - **Convenience:** programs need not care where in RAM they sit.
    - **More than RAM:** pages can live on disk and be loaded when needed.
    - **Sharing:** many processes can map the same physical pages (the C
      library, a shared file).
- **Page fault:** touching a page that is not in RAM makes the CPU call the
  kernel. If the page is on disk (**major fault**, slow) the kernel reads it
  in, fixes the table, and the instruction retries. If it only needs a
  fresh zeroed page or is already in memory (**minor fault**), it is much
  cheaper. If the address was never valid, the program gets a **segmentation
  fault** and is killed.
- **Swap:** when RAM is short, the kernel writes rarely used pages to disk.
  A machine that constantly swaps becomes extremely slow ("thrashing").
- **Copy-on-write:** after `fork`, parent and child share pages marked
  read-only. The first write to a page copies just that page. That is how
  starting a process is cheap. The same idea appears in
  [Union Filesystem: copy-on-write for containers](../../cloud-devops/docker/docker-production-images.md#union-filesystem-why-layers-actually-cache-and-why-a-deleted-secret-isnt-really-gone).
- **`mmap`:** map a file into memory, so reading memory reads the file. The
  kernel loads pages on demand.
- **Out of memory:** when memory runs out and swap is no help, Linux's
  **OOM killer** picks a process and kills it. This is exactly what
  "OOMKilled" means in containers: a limit (a *cgroup*) triggered it. See
  [cgroups](../../cloud-devops/docker/docker-production-images.md#cgroups-how-much-the-process-is-allowed-to-use).
- **Why it matters to you:** memory use of a Python process is virtual
  first. See [Memory model](../../python/language-fundamentals/python-internals-and-advanced-oop.md).

## 5. "How does the kernel talk to devices? Interrupts, drivers and files"

**Answer:** Devices signal the kernel with interrupts, drivers translate
between each device and a common interface, and the file system turns raw
disk blocks into files.

- **Interrupt:** a hardware signal that makes the CPU pause what it is doing,
  save its place, and run a kernel *handler*. Network card got a packet,
  disk finished, key pressed, timer ticked. Without interrupts the CPU
  would have to keep asking each device "anything yet?" (polling).
- **Driver:** kernel code that knows one kind of device. Applications see
  the same `read`/`write` interface for an NVMe disk and a USB stick.
  Drivers run with full privilege, which is why driver bugs are dangerous.
- **DMA:** a device copies data straight to or from RAM by itself, then
  interrupts once. The CPU is free meanwhile.
- **File system:** turns raw disk blocks into folders, files, names and
  permissions (ext4, XFS, NTFS, APFS). The kernel's **VFS** (virtual file
  system) layer lets the same `open` call work on all of them, and on network
  and in-memory file systems.
- **Page cache:** the kernel keeps recently used file data in spare RAM. A
  second read of the same file is served from memory without touching the
  disk. This is why free RAM is not wasted on Linux. It is used as cache and
  given back when programs need it.
- **Writes are delayed:** `write()` usually copies data into the page cache
  and returns. The kernel flushes it to disk soon after. `fsync()` forces
  the flush, which is how databases make data durable. See
  [Write a file safely](../../python/standard-library/pathlib-and-file-operations.md#3-how-do-you-write-a-file-safely-so-a-crash-mid-write-doesnt-leave-a-corrupted-file).
- **Networking:** the kernel's network stack handles TCP/IP. Your program
  uses sockets (file descriptors). See
  [Network Security Fundamentals](../../security/network-security-fundamentals.md).

## 6. "So how does a computer process data, end to end?"

**Answer:** Layer by layer. The CPU executes instructions, the kernel shares
the CPU and memory and handles the devices, and each layer uses the fastest
storage it can.

- **Example: open a photo.**
    1. Your program asks the kernel to read the file (a system call, §2).
    2. The kernel finds the bytes through the file system. If they are in the
       page cache, it copies them. Otherwise the disk driver reads them into
       RAM with DMA, and an interrupt says it is done (§5).
    3. Meanwhile the scheduler ran other programs while yours waited (§3).
    4. Your program's code runs on the CPU, one instruction at a time at
       billions per second (the fetch, decode, execute loop in
       [Computer Architecture](computer-and-cpu-architecture.md)), turning
       the bytes into pixels. Its memory is virtual, mapped by the MMU (§4).
    5. It asks the kernel to draw the pixels. The graphics driver sends them
       to the screen hardware.
- **Everything is bits.** Text, images, programs and numbers are all bytes.
  The meaning comes from the program that interprets them. See
  [How Interpreters & Compilers Actually Work](how-interpreters-and-compilers-work.md)
  for how your source code becomes the instructions the CPU runs.
- **Storage is a hierarchy, and each step is far slower than the one above**
  (rough orders of magnitude):

| Where | Typical access time | Size |
|---|---|---|
| CPU registers | under 1 nanosecond | a few hundred bytes |
| CPU cache (L1 to L3) | about 1 to 40 nanoseconds | kilobytes to tens of MB |
| RAM | about 100 nanoseconds | gigabytes |
| SSD | about 100 microseconds | hundreds of GB to TB |
| Spinning disk | about 10 milliseconds | TB |
| Network (same data center) | about 0.5 milliseconds | unlimited |

- **That is why the design looks the way it does:** the page cache keeps
  disk data in RAM, the CPU cache keeps RAM data near the core, and the
  scheduler runs something else instead of waiting. Fast programs mostly
  avoid slow trips. See [Big-O & the Hardware Underneath It](../../dsa/big-o-and-memory-hardware.md).

## 7. "What happens when a computer boots?"

<svg viewBox="0 0 900 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Live view of the boot sequence: firmware starts the bootloader, which loads the kernel, which starts the first user process, which starts all the services" style="width:100%;max-width:900px;height:auto;display:block;margin:0 auto;font-family:sans-serif">
<path d="M170 130 L190 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M350 130 L370 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M530 130 L550 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<path d="M710 130 L730 130" fill="none" stroke="#8a98ab" stroke-width="2" stroke-opacity="1" stroke-dasharray="6 6"><animate attributeName="stroke-dashoffset" from="12" to="0" dur="1s" repeatCount="indefinite"/></path>
<rect x="10" y="90" width="160" height="80" rx="8" fill="#f0f0f0" stroke="#999"/>
<text x="90" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Firmware</text>
<text x="90" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">UEFI / BIOS</text>
<text x="90" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">checks hardware</text>
<rect x="190" y="90" width="160" height="80" rx="8" fill="#e8f0fe" stroke="#4a6fa5"/>
<text x="270" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Bootloader</text>
<text x="270" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">GRUB</text>
<rect x="370" y="90" width="160" height="80" rx="8" fill="#fdecea" stroke="#d9534f"/>
<text x="450" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Kernel</text>
<text x="450" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">sets up memory,</text>
<text x="450" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">drivers, scheduler</text>
<rect x="550" y="90" width="160" height="80" rx="8" fill="#e6f4ea" stroke="#3f8f5a"/>
<text x="630" y="125.5" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Init (PID 1)</text>
<text x="630" y="142.5" text-anchor="middle" font-size="11" fill="#1a1a1a">systemd</text>
<rect x="730" y="90" width="160" height="80" rx="8" fill="#d6f1e1" stroke="#3f8f5a"/>
<text x="810" y="117" text-anchor="middle" font-size="13" font-weight="bold" fill="#1a1a1a">Services</text>
<text x="810" y="134" text-anchor="middle" font-size="11" fill="#1a1a1a">network, ssh,</text>
<text x="810" y="151" text-anchor="middle" font-size="11" fill="#1a1a1a">your apps</text>
<rect x="7" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0085;0.0169;0.1102;0.1186;1" dur="23.6s" repeatCount="indefinite"/></rect>
<rect x="187" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1773;0.1858;0.2154;0.2239;1" dur="23.6s" repeatCount="indefinite"/></rect>
<rect x="367" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.3377;0.3462;0.3758;0.3843;1" dur="23.6s" repeatCount="indefinite"/></rect>
<rect x="547" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.498;0.5065;0.5362;0.5447;1" dur="23.6s" repeatCount="indefinite"/></rect>
<rect x="727" y="87" width="166" height="86" rx="10" fill="none" stroke="#f5a623" stroke-width="4" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6584;0.6669;0.6965;0.705;1" dur="23.6s" repeatCount="indefinite"/></rect>
<text x="450" y="240" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.0127;0.0212;0.1186;0.1271;1" dur="23.6s" repeatCount="indefinite"/>1. Power on. Firmware tests the hardware and finds a bootable disk</text>
<text x="450" y="240" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1271;0.1356;0.279;0.2875;1" dur="23.6s" repeatCount="indefinite"/>2. The bootloader loads the kernel (and a small starter filesystem) into memory</text>
<text x="450" y="240" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2875;0.296;0.4394;0.4478;1" dur="23.6s" repeatCount="indefinite"/>3. The kernel starts: memory, interrupts, drivers, scheduler. It mounts the root filesystem</text>
<text x="450" y="240" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4478;0.4563;0.5997;0.6082;1" dur="23.6s" repeatCount="indefinite"/>4. The kernel starts its first program, PID 1. Every other process descends from it</text>
<text x="450" y="240" text-anchor="middle" font-size="12" font-weight="bold" fill="#1a1a1a" opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6082;0.6167;0.7601;0.7686;1" dur="23.6s" repeatCount="indefinite"/>5. Init starts services: networking, logging, login. The machine is ready for you</text>
<g opacity="0"><animateMotion dur="23.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.1271;0.1858;1" path="M90 130 L270 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.1271;0.1335;0.1794;0.1858;1" dur="23.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="23.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.2875;0.3462;1" path="M270 130 L450 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.2875;0.2938;0.3398;0.3462;1" dur="23.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="23.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.4478;0.5065;1" path="M450 130 L630 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.4478;0.4542;0.5002;0.5065;1" dur="23.6s" repeatCount="indefinite"/><circle r="7" fill="#e08a1e" stroke="#ffffff" stroke-width="2"/></g>
<g opacity="0"><animateMotion dur="23.6s" repeatCount="indefinite" calcMode="linear" keyPoints="0;0;1;1" keyTimes="0;0.6082;0.6669;1" path="M630 130 L810 130"/><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;0.6082;0.6146;0.6605;0.6669;1" dur="23.6s" repeatCount="indefinite"/><circle r="7" fill="#2e9b5f" stroke="#ffffff" stroke-width="2"/></g>
</svg>

**Answer:** A chain of small programs, each loading the next, until the
kernel starts the first user program.

1. **Firmware** (UEFI, or the older BIOS) is stored on the motherboard. It
   tests the hardware and finds a boot device.
2. **Bootloader** (GRUB, systemd-boot) loads the kernel and a small starter
   file system into memory, and jumps to the kernel.
3. **The kernel** sets up memory management, interrupts, drivers and the
   scheduler, then mounts the real root file system.
4. **Init (PID 1):** the kernel starts its first program, usually `systemd`.
   Every other process descends from it. If PID 1 exits, the system panics.
5. **Services** start: networking, logging, login screens, your applications.

- **Useful commands:** `dmesg` shows the kernel's boot and hardware
  messages, and `systemctl status` shows services.
- **Kernel modules:** drivers can be loaded after boot (`lsmod`, `modprobe`),
  so the kernel does not need every driver built in.
- **Docker containers do not boot.** They start a normal process on the
  already-running host kernel. See the next section.

## 8. "How do containers and virtual machines relate to the kernel?"

**Answer:** Containers share the host's kernel. Virtual machines each run
their own.

- **Container:** an ordinary process with a restricted view of the system
  (namespaces) and resource limits (cgroups), both features of the same
  kernel. It starts in milliseconds because nothing boots. See
  [What a Container Actually Is](../../cloud-devops/docker/docker-production-images.md#what-a-container-actually-is)
  and [Docker Architecture & Runtimes](../../cloud-devops/docker/docker-architecture-and-runtimes.md).
- **Virtual machine (VM):** a hypervisor pretends to be hardware, and each VM
  boots its own full kernel. Stronger isolation, heavier, slower to start.
  This is the EC2 model. See
  [EC2, AMIs & Launch Templates](../../cloud-devops/aws/compute/compute-and-scaling.md).
- **Security consequence:** because containers share one kernel, a kernel
  bug can let a process escape. Cloud services therefore often wrap
  containers in microVMs (AWS Fargate does). See
  [Container Security Hardening](../../cloud-devops/docker/container-security-hardening.md).
- **Linux fundamentals for operators:** processes, signals, services, disks
  and permissions in practice are in
  [Linux Fundamentals for DevOps](../../cloud-devops/foundations/linux-fundamentals-for-devops.md).

## 9. Interview Questions You're Likely to Get Asked

**Concepts**

- "What is a kernel and what does it do?" — expects the program with full
  hardware access that shares the CPU, memory and devices (§1).
- "Kernel vs operating system?" — expects the kernel is the core, the OS adds
  tools and libraries (§1).
- "Monolithic kernel vs microkernel?" — expects in-kernel services (fast,
  larger fault surface) vs separate services (safer, more messaging) (§1).

**How it works**

- "What is a system call, and why do we need them?" — expects the controlled
  user-to-kernel doorway that keeps programs isolated (§2).
- "User mode vs kernel mode?" — expects CPU privilege levels enforced in
  hardware (§2).
- "What is a context switch, and what does it cost?" — expects saving and
  loading thread state, plus cold CPU caches (§3).
- "Process vs thread?" — expects separate memory vs shared memory (§3).
- "What is virtual memory, and what does it give you?" — expects private
  address spaces, isolation, more than RAM (§4).
- "What is a page fault?" — expects the kernel loads or fixes a page, major
  vs minor (§4).
- "What is an interrupt?" — expects a hardware signal that makes the CPU run
  a kernel handler (§5).
- "What happens when you press the power button until you can log in?" —
  expects firmware, bootloader, kernel, init, services (§7).

**Applied**

- "Why is a container not a virtual machine?" — expects shared kernel vs
  separate kernels (§8).
- "A process was OOMKilled. What happened?" — expects the memory limit or
  the OOM killer (§4).
- "Why can a program that waits on I/O still let the machine stay busy?" —
  expects blocking and scheduling another thread (§3).

## Code Samples

No dedicated code samples for this page. See your own kernel at work
(Linux):

```bash
uname -r                                   # kernel version
dmesg | head                               # the kernel's own boot messages
cat /proc/cpuinfo | head                   # what the kernel knows about the CPU
cat /proc/meminfo | head                   # memory, page cache and swap
ps -eLf | head                             # processes and their threads (the scheduler's tasks)
vmstat 1 5                                 # context switches (cs), interrupts (in), swapping (si/so)
strace -c python3 -c "print(open('/etc/hostname').read())"   # count the system calls a tiny program makes
lsmod | head                               # loaded kernel modules (drivers)
```
