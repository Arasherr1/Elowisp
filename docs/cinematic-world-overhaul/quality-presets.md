# Resolution and artwork budgets

The public presets still use a single selector. [Quality](../../src/render/quality.ts) separates buffer selection from specialized artwork. Each column below is requested detail. Hardware can lower the first row independently.

| Budget | Low | Medium | High | Ultra |
| --- | ---: | ---: | ---: | ---: |
| Short axis | 360 | 480 | 720 | 1080 |
| Legacy geometry | 0 | 1 | 2 | 2 |
| Specialized artwork | 0 | 1 | 2 | 3 |
| Relief texels per authoring unit | 12 | 18 | 24 | 32 |
| Bank density multiplier | 0.42 | 0.72 | 1 | 1.26 |
| Full Live dust emitter | 64 | 192 | 448 | 576 |
| Depths nursery group | 5 | 9 | 13 | 17 |
| Whale skin width | 144 | 224 | 320 | 512 |
| Contact, star, beacon | Contact | + star | + beacon | + beacon |
| Water / reflection tier | 0 | 1 | 2 | 3 |
| Existing Ember director | 0 | 1 | 2 | 3 |

Ultra also adds cutwork, fanlight divisions, a nested orrery, extra vault growth, a finer articulated body and a second caustic accent. Some shaders share code across adjacent budgets. A reduced presentation suppresses decorative motion and selects shorter endings. It retains authored geometry and actionable feedback.

Auto starts at High. On sustained pressure its sequence is High with mesh 2, High with 1, Medium with 0, Low with 0. A mean above 23 ms over the sampling window lowers detail. Individual intervals contribute at most 70 ms to that mean. A separate four-second overload measure admits sustained 100–499 ms frames. Invalid or half-second gaps reset the estimator. Five healthy windows below 18 ms are required for a step up. A resize, context loss, pause or suspension discards timing history. A pathological renderer slower than two FPS may repeatedly reset. Select Low manually in that case. Auto never selects Ultra.
