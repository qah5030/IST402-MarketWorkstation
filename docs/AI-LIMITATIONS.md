# Observed model limitations

The live NVIDIA model returned text, decision JSON and an image interpretation. These are provider observations, not an endorsement of accuracy. One chat response repeated itself. A hold decision explanation referred to a historical sell bar and included a numerically inconsistent comparison. The application used its own computed signal (`hold`) and made no order. The vision reply described apparent trends and numerical labels; it was not independently verified as an exact reading of every chart feature.

These observations are why model explanations, image interpretations and audio conversation cannot directly authorize trades. The deterministic code controls schema acceptance, completed signals, source age, revision checks, idempotency and accounting. A valid JSON shape does not establish a correct explanation.
