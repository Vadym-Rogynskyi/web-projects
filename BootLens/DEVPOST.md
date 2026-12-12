# BootLens
Spot missing startup programs and conflicting destinations in QNX 8.0 image buildfiles before building an image.

## Inspiration
A developer can ship the right binary under the wrong name. In the sample, the host file is called collector, but the image installs it at /bin/collect. A startup script looking for /bin/collector will miss that declaration.

## What it does
BootLens compares programs launched in a QNX mkifs [+script] block with image destinations. Click a finding to jump to its line, edit the file locally, or export a JSON report. The Linux CLI uses the same checks for automated review.

## How it works
The analyze function in index.html indexes target paths and records launch lines before matching them. This lets the script refer to files declared later. It skips internal commands such as display_msg and waitfor. check.js runs the analyzer with Node.js and returns a nonzero status for findings or absent launch coverage.

## Results and limits
Run node tests.js from the project directory. The broken sample flags lines 5, 6 and 12. The corrected sample matches all three programs. These are synthetic fragments tested on a Linux host. Static matches cannot prove a successful boot. Includes, filesystem mounts and dynamic search paths need manual review.

## Next steps
Compare the manifest against a built image using QNX SDP 8.0 and test on x86_64 QEMU. Add coverage for included buildfiles.

## Development disclosure
AI generated the prototype code, tests, documentation and demo from the project brief. The video displays actual Linux command output in a rendered terminal layout.
