# Reproducing the QNX 8.0 host checks

From the BootLens directory on Linux, run `node tests.js`. The assertions pass silently. Then run `node check.js broken.build` and `node check.js fixed.build`. The first command intentionally exits with status 1. Run the second separately.

## Observed output on Linux

```text
v24.24.0
3 launches   /   3 paths   /   3 findings
L5  No image entry · /bin/collector
    Check the launch path or add the executable to the image.
L6  No image entry · dashboard
    Check the launch path or add the executable to the image.
L12  Repeated destination · /etc/app.cfg
    Also declared on line 11. Choose one source for this path.
Exit code 1
3 launches   /   4 paths   /   0 findings
L3  Found declaration for sensor-hub
L5  Found declaration for /bin/collector
L6  Found declaration for dashboard
Exit code 0
```

## Why these checks are QNX-specific

In the mkifs file declaration `/bin/collect=collector`, the left side is the image destination. A host source named collector does not satisfy a [+script] launch of /bin/collector. The corrected fixture restores the full destination. It also declares dashboard under the assumed /proc/boot prefix and keeps only one source for /etc/app.cfg.

In [index.html](index.html), analyze() checks declarations after scanning the script so declarations can occur later. It recognizes internal commands including waitfor and display_msg. [check.js](check.js) uses the same function. [tests.js](tests.js) additionally checks a malformed block, a modifier, absent launches and equal basenames at different absolute paths.

[QNX SDP 8.0 mkifs reference](https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.utilities/topic/m/mkifs.html)

These are synthetic fragments. This test exercises the host analyzer only. It makes no claim about an SDK build, emulator run or boot outcome.
