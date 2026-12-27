# Scene construction in milliseconds

Each row gives the time inside the world constructor for stages 1 through 11. The first two rows warm the two local versions. Across the following eight rows the pooled median of 44 builds per revision was 107.40 ms for the original and 103.75 ms for the update. [Reproduction and limitations](README.md#measurements) cover the difference from interactive scene replacement.

| Version | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before | 102.2 | 164.3 | 196.5 | 190.6 | 94.8 | 137.1 | 130.7 | 91.6 | 65.7 | 94.8 | 87.6 |
| After | 90.5 | 145.8 | 197.8 | 192.9 | 159.8 | 127.4 | 147.8 | 78.5 | 89.9 | 76.3 | 86 |
| After | 105.4 | 80 | 93.1 | 112.8 | 84.3 | 125.4 | 151.2 | 91.8 | 66.5 | 72.1 | 69.4 |
| Before | 261.5 | 71.4 | 97.9 | 111.9 | 107.9 | 108.6 | 95.4 | 64.1 | 79.9 | 89.5 | 81.8 |
| Before | 95.3 | 86 | 96.5 | 162.4 | 97.7 | 152.3 | 110 | 122.4 | 122.1 | 72 | 72.1 |
| After | 86.8 | 62.7 | 93.2 | 94.1 | 72.6 | 189.1 | 136.9 | 123.9 | 108.4 | 108.3 | 59.9 |
| After | 102.1 | 127.3 | 137.3 | 200.5 | 366.8 | 232.7 | 171.1 | 160 | 173.7 | 117.8 | 134.7 |
| Before | 113.6 | 92.8 | 121.4 | 105.1 | 83.7 | 114.5 | 111.6 | 342.1 | 167.2 | 144.9 | 155.9 |
| Before | 140.5 | 100.9 | 105.5 | 125.8 | 106.9 | 87.7 | 76.8 | 237.6 | 128.6 | 113.5 | 62.6 |
| After | 173 | 66.8 | 98 | 110.4 | 93.8 | 70.2 | 94.1 | 128.4 | 52.6 | 64.2 | 94.5 |
