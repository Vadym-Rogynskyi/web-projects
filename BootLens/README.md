# BootLens
Offline host tool for QNX SDP 8.0 mkifs startup review. Category — Developer Tooling & Host Tools.

Open index.html locally in a modern browser or run these commands on Linux with Node 18+ from the project directory. No compilation, dependencies, board, or SDK required for analysis.

    node tests.js
    node check.js broken.build
    node check.js fixed.build
    node check.js fixed.build --json

Exit 1 means review findings, 2 means missing arguments or no commands checked, 0 means checked commands with no findings. File read errors also fail the process. Optional browser test requires Python Playwright and its Chromium installation, then python test.py.

## Walkthrough
Compare lines 5 and 10 of broken.build. The script launches /bin/collector while the target mapping installs /bin/collect. The right side names the host source. Match the target to the script, declare dashboard and keep one config. Compare fixed.build. Both examples are synthetic fragments, with fictional programs. Neither is a bootable image.

For a real target, inspect a copy of your QNX 8.0 x86_64 QEMU BSP buildfile, review findings, then follow the BSP build and boot instructions using SDP 8.0 mkifs. Never replace your BSP with the examples. No target boot or SDK validation performed.

The checker handles simple one-line file declarations and multiline [+script] blocks with standalone closing braces. Bare launches match by basename. Absolute launches require exact paths. Some internal commands are excluded. Bootstrap and inline contents are skipped. Includes, quoting, custom prefixes, directory expansion, links, environment expansion, PATH, permissions, host binaries and runtime mounts are not resolved. Expect false positives and missed issues.

Reference: https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.utilities/topic/m/mkifs.html
Developed with AI assistance. Apache-2.0.
