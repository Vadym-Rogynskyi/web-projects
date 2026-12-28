# CutKind

[Open planner](https://vadym-rogynskyi.github.io/web-projects/cutkind/index.html) · [Watch 24-second captioned demo](https://vadym-rogynskyi.github.io/web-projects/cutkind/demo.html)

A teacher can turn donated sheets into a set of learning cards without sending student data anywhere. Download index.html and open it locally for offline planning. No build, account or dependencies. The optional video is embedded in demo.html.

## Method
Measure usable paper after trimming damaged edges. Enter whole millimeters. For each sheet direction, the solver enumerates the number of unrotated strips and fills the remaining span with rotated strips. It keeps the largest count and rounds up the sheets needed. The comparison assumes all cards follow the entered orientation. White space shows the unused area. Utilization counts only requested cards.

This is a strip layout, not a global packing guarantee. Assumes identical sheets, rectangular cards, no gap and zero blade width. Use the printed dimensions, not the scale of the picture. Print full and last sheets separately.

## Reproduce the demo
1. Default 25 students × 1 card, 80 × 50 mm on A4. Expect 14 plus 11, compared with 3 fixed-grid sheets.
2. Select Offcut. Expect 8 per sheet and 4 sheets.
3. Change card width to 70 mm. Expect 9 per sheet and 3 sheets.
4. Enter a 1 mm sheet width. Expect no fit.

Built for Code for Humanity with AI assistance for coding, testing, demo production and documentation. All examples are simulated.