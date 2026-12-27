# Paired samples

[Validation](validation.md)

## Movement

`scripts/art-motion.mjs` alternates local checkouts on a 360 × 640 touch viewport, DPR 2, High. Each stage starts at the same checkpoint with two warm frames. The test holds D for twelve 50 ms steps. World coordinates must agree at every step. Each number in `ms` measures elapsed wall time for simulation, submission and synchronous one-pixel readback. These are controlled measurements. They do not represent native frame pacing.

```jsonl
{"level":4,"stone":2,"version":"before","ms":[282.8,255.5,357.5,303.6,287.5,304,279.3,297.4,254.2,293.9,299,290.4],"end":"[21.10000000000001,2.4,0]","stats":"42 calls / 56978 triangles"}
{"level":4,"stone":2,"version":"after","ms":[265,265,222.1,222,256.7,221.3,224.6,249.1,221.5,240.7,245.8,222.4],"end":"[21.10000000000001,2.4,0]","stats":"41 calls / 42621 triangles"}
{"level":7,"stone":1,"version":"after","ms":[203.7,211,214.6,199,221.8,204.9,197.1,243.1,207.4,200.4,207.5,196.7],"end":"[20.60000000000001,2.4,0]","stats":"38 calls / 36030 triangles"}
{"level":7,"stone":1,"version":"before","ms":[267.2,226.9,266.5,235.2,301.3,309.7,273,269.2,310.1,232.2,269.5,236.4],"end":"[20.60000000000001,2.4,0]","stats":"40 calls / 45966 triangles"}
{"level":8,"stone":1,"version":"before","ms":[270,209.8,226.3,215.2,204.9,246.4,302.9,215.4,215.6,214.7,260.3,209.2],"end":"[13.600000000000009,0,0]","stats":"48 calls / 44528 triangles"}
{"level":8,"stone":1,"version":"after","ms":[234.7,260.4,193.9,192,163.3,190.8,201.2,195.6,189.5,185.8,196.1,192.9],"end":"[13.600000000000009,0,0]","stats":"46 calls / 34857 triangles"}
{"level":9,"stone":1,"version":"after","ms":[270.6,228.6,205.4,197.8,267.9,202.7,211.6,199.1,190.9,210.7,206.1,200.7],"end":"[13.600000000000009,0,0]","stats":"47 calls / 43080 triangles"}
{"level":9,"stone":1,"version":"before","ms":[246,251.3,287.6,223,240.5,219.2,213.9,225,287.6,257.3,231.3,288.9],"end":"[13.600000000000009,0,0]","stats":"47 calls / 48526 triangles"}
{"version":"before","count":48,"mean":259.6791666666667,"median":258.8,"p95":309.7}
{"version":"after","count":48,"mean":215.6604166666667,"median":207.45,"p95":265}
```

## Local production builds

Each row uses a new browser context and a completed eleven-gate save fixture. The browser loads the menu, taps Start, then measures 31 intervals after entering the restored home. The page reads back a pixel only at startup. `bytes` covers the encoded resources the browser requested. Each server used an uncompressed static dist folder.

```jsonl
{"version":"before","firstPixel":3713,"meanMs":375.2,"fps":2.67,"stats":"54 calls / 98226 triangles","bytes":828527}
{"version":"after","firstPixel":3016,"meanMs":310.6,"fps":3.22,"stats":"54 calls / 96893 triangles","bytes":838876}
{"version":"after","firstPixel":2941,"meanMs":348.3,"fps":2.87,"stats":"54 calls / 96893 triangles","bytes":838876}
{"version":"before","firstPixel":3843,"meanMs":345.5,"fps":2.89,"stats":"54 calls / 98226 triangles","bytes":828527}
{"version":"before","firstPixel":3157,"meanMs":366.2,"fps":2.73,"stats":"55 calls / 99522 triangles","bytes":828527}
{"version":"after","firstPixel":3102,"meanMs":321.8,"fps":3.11,"stats":"54 calls / 96893 triangles","bytes":838876}
```

## World construction

Rows give milliseconds in catalog order. The alternating local development run calls the existing scene constructor at High and disposes the scene on each pass. The script excludes the first pass for each version. There are 44 retained timings per version. No render or texture upload is included.

```text
Before 348.9 135.1 225.4 241.5 141.1 140.5 146.6 198.6 185.1 111.4 173.7
After 181.3 176.1 284.8 171.8 145.1 197.1 143.3 124.2 137.5 99.9 88.6
After 83.9 136.3 112.6 88.8 134.5 96.6 92.8 71.9 85.4 124.5 85.5
Before 164.7 141.1 133.5 149.5 108.1 178.7 148.9 104.4 87.4 89.3 79.4
Before 138.4 175.6 136.7 141.6 132.1 182.5 174 161.7 135.1 126.6 112
After 77 69.8 78.2 97.7 80.9 95.9 107.5 115.3 231.6 107.1 78.7
After 72.8 77.6 79.3 96 119.2 106.4 80.5 63.4 58.2 61.1 67.5
Before 117.5 111.9 102.7 260.2 158.3 130.6 138.3 100 82 85.7 79.1
Before 222.4 118.1 108.6 144 103.6 98.2 128.9 159.2 118.6 101 83.1
After 165.8 190.5 149.9 117.3 85.8 107.8 99.5 75.7 74.8 78.1 73.1
Before median ms after warm-up 129.75
After median ms after warm-up 87.3
```
