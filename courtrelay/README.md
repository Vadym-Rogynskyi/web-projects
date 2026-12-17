# CourtRelay

[Try the live planner](https://vadym-rogynskyi.github.io/web-projects/courtrelay/) · [Network manifest](./agent-manifest.json) · [Agent graph](./courtrelay.network.json)

Doubles practice needs four people, one playable court, a shared time and a price that works for everyone. CourtRelay replans an afternoon in the browser, keeping an existing hold visible until the person in charge explicitly changes it.

## Reproduce the rain scenario

1. Start with dry weather and review Parkside at 4 PM. Hold it in the current tab.
2. Choose Rain. The hold stays visible with a conflict. Ridge Club is available indoors at 4:30 PM for $24. Review the switch and accept it.
3. Enable Late arrival. Jules now needs 5:30 PM. At the same start time West Hall costs $16, so it wins the tie.
4. Try 120 minutes. Nobody can fit two hours into the remaining 90 minutes. A new hold is disabled. Return to 60 minutes and review the draft.
5. Release the hold. Reset restores the practice controls. Refreshing clears the entire session.

The four venues, roster, slots, weather and holds are synthetic. Prices are prorated by session length. Each listed start has capacity for any supported duration subject to player windows. Other settings cannot move or cancel a hold. This demo sends no messages and makes no transactions or real reservations.

## Run and test

Serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/. The site uses browser ES modules and fetch. No build or key required.

Run `node test.mjs` with Node 20 or newer. An independent exhaustive slot search checks the planner across 744 combinations of controls. The tests concern the fixture planner, not a live booking provider.

## How the network works

The Cognizant browser engine loads the manifest, links and resolved Neuro SAN JSON graph. Its built-in browser://mock router deterministically walks the declared tools. The captain delegates to surface and calendar. Each calls a read-only site action. The captain's ranking action consumes those two reports. The UI renders the actual tool results instead of relying on model-generated numbers. Holds and exports are explicit UI operations outside the model tool list. The ranking code and its checks are reusable independently of the UI.

The optional model panel runs an explanation through a user-selected provider with the model and API key supplied for that request. Only use it with a provider you trust. Usage charges may apply. The planner does not depend on access to a paid model. The key is not saved in the project. Peer access is closed for this demo. The bundled reference runtime supports peer loading, but no live third-party peer or real provider was used in testing. The graph relies on this site's local actions. No certification of full protocol conformance is claimed.

## Credits

Built for the Open Agentic Web Challenge in December 2026 with AI assistance from OpenAI ChatGPT/Codex for design, implementation, testing, demo production and documentation. The custom planner, hold review, illustration, interaction design and test suite extend the supplied runtime.

Original code is available under Apache-2.0. The runtime directory includes the applicable unmodified modules from [Cognizant AI Labs' published browser runtime](https://github.com/cognizant-ai-labs/agentic-web/tree/main/skills/agentify-website/runtime), Apache-2.0. See runtime/README.md and runtime/LICENSE.txt. Only the built-in browser loop is used. The optional LangChain bundle is not included. Manrope and Space Grotesk Latin variable fonts are bundled via Fontsource under their included SIL Open Font Licenses.
