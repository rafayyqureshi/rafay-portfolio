(() => {
  "use strict";
  const studio = "https://rafay-qureshi-studio.netlify.app/";
  const byId = (id) => document.getElementById(id);
  const cases = {
    "prism-score": () => {
      const Core = (() => {
        function trace(data) {
          const light = (i, r) => {
            let p = 4 * (i + 48 * r);
            return 0.3 * data[p] + 0.6 * data[p + 1] + 0.1 * data[p + 2];
          };
          return Array.from({ length: 48 }, (_, i) => {
            let best = -1,
              row = 9;
            for (let j = 1; j < 18; j++) {
              let score =
                Math.abs(light(i, j) - light(i, j - 1)) + 0.12 * light(i, j);
              if (score > best) {
                best = score;
                row = j;
              }
            }
            let p = 4 * (i + 48 * row);
            return { row, tone: (data[p] - data[p + 2] + 255) / 510 };
          });
        }
        function synth(notes, ink, bpm, mode, rate) {
          const a = [
              [0, 3, 5, 7, 10],
              [0, 2, 4, 7, 9],
              [0, 2, 4, 6, 8, 10],
            ][mode],
            step = 15 / bpm,
            n = Math.round(rate * step * notes.length),
            result = new Float32Array(n);
          notes.forEach(({ row, tone }, i) => {
            const k = 17 - (ink.get(i) ?? row),
              freq =
                110 * 2 ** (Math.floor(k / a.length) + a[k % a.length] / 12),
              start = Math.round(i * rate * step);
            for (let j = start; j < Math.min(n, start + step * rate * 3); j++) {
              const t = (j - start) / rate,
                p = 2 * Math.PI * t * freq;
              result[j] +=
                0.32 *
                (i % 4 ? 0.68 : 1) *
                Math.min(1, t * 200) *
                Math.exp(-t * 9) *
                Math.min(1, (n - j) / 200) *
                (Math.sin(p) +
                  tone * 0.32 * Math.sin(2 * p) +
                  0.11 * Math.cos(3 * p));
            }
          });
          return result;
        }
        return { trace, synth };
      })();

      let a = new Uint8Array(48 * 18 * 4);
      a.fill(255, 48 * 4 * 8);
      let r = Core.trace(a).filter((v) => v.row === 8);
      return [r.length === 48, r.length + " matching notes"];
    },
    taptrace: () => {
      const Core = (() => {
        function hits(a, rate) {
          const n = Math.max(1, Math.round(rate * 0.012)),
            powers = [];
          for (let i = 0; i < a.length; i += n) {
            let q = 0;
            for (let j = i; j < Math.min(i + n, a.length); j++) q += a[j] ** 2;
            powers.push(Math.sqrt(q / n));
          }
          const rise = powers.map((v, i) =>
              Math.max(0, v - (powers[i - 1] || 0)),
            ),
            peak = rise.reduce((m, x) => Math.max(m, x), 0),
            out = [];
          rise.forEach((r, i) => {
            let t = (i * n) / rate;
            if (
              r > 0.1 * peak &&
              r >= (rise[i - 1] || 0) &&
              r >= (rise[i + 1] || 0) &&
              t - (out.at(-1) ?? -1) > 0.11
            )
              out.push(t);
          });
          return out;
        }
        function search(times, taps) {
          const m = taps.length;
          if (m < 3) return [];
          const out = [],
            len = taps.at(-1) - taps[0];
          for (let i = 0; i <= times.length - m; i++) {
            let end = times[i + m - 1],
              span = end - times[i],
              stretch = span / len;
            if (stretch < 0.4 || stretch > 2.5) continue;
            let error = 0;
            for (let j = 1; j < m; j++)
              error += Math.abs(
                Math.log(
                  (times[i + j] - times[i + j - 1]) /
                    ((taps[j] - taps[j - 1]) * stretch),
                ),
              );
            out.push({
              time: times[i],
              end,
              stretch,
              score: Math.round(100 * Math.exp((-2 * error) / (m - 1))),
            });
          }
          return out
            .sort((a, b) => b.score - a.score)
            .reduce((a, v) => {
              if (
                a.length < 3 &&
                !a.some((w) => w.end > v.time && v.end > w.time)
              )
                a.push(v);
              return a;
            }, []);
        }
        function demo(rate) {
          let samples = new Float32Array(rate * 14);
          [
            [0.5, 1],
            [2.8, 0.68],
            [5.1, 1.35],
            [8.2, 1.2],
            [11, 0.84],
          ].forEach(([t, k], i) => {
            (i === 1 || i === 3
              ? [0, 0.55, 0.83, 1.2, 1.5]
              : [0, 0.25, 0.5, 1, 1.5]
            ).forEach((v, j) => {
              let start = Math.floor((v * k + t) * rate);
              for (let n = 0; n < rate * 0.28; n++) {
                let u = n / rate;
                samples[start + n] =
                  0.65 *
                  Math.exp(-20 * u) *
                  Math.sin(6.28 * ((j % 2 ? 490 : 210) + i * 39 - 96 * u) * u);
              }
            });
          });
          return samples;
        }
        return { demo, hits, search };
      })();

      const h = Core.hits(Core.demo(22050), 22050),
        m = Core.search(h, [0, 0.25, 0.5, 1, 1.5]);
      return [
        m.length === 3 && m.every((r) => r.score > 90),
        m.length + " clips above 90 similarity",
      ];
    },
    inkshift: () => {
      const Core = (() => {
        function plan(model, input, target, infer) {
          let pixels = input.slice(),
            steps = [];
          const margin = (r) =>
            r.scores[target] -
            Math.max(...r.scores.filter((_, j) => j !== target));
          for (let k = 0; k < 64; k++) {
            const before = infer(model, pixels);
            if (before.top === target) break;
            let best = margin(before),
              choice;
            for (let i = 0; i < 64; i++)
              for (let value of [0, 16]) {
                if (pixels[i] === value) continue;
                const trial = pixels.slice();
                trial[i] = value;
                const guess = infer(model, trial),
                  m = margin(guess);
                if (m > best + 1e-8) {
                  best = m;
                  choice = {
                    i,
                    value,
                    pixels: trial,
                    top: guess.top,
                    margin: m,
                  };
                }
              }
            if (!choice) break;
            steps.push(choice);
            pixels = choice.pixels;
          }
          return steps;
        }
        return { plan };
      })();
      // Pure numeric routines shared by the browser and the verification suite.
      const GlyphEngine = (() => {
        "use strict";
        const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

        function decode(encoded) {
          if (typeof encoded !== "string" || !/^[0-9a-g]{64}$/.test(encoded)) {
            throw new Error(
              "Invalid sample. Expected 64 pixels in the range 0 to 16.",
            );
          }
          return Array.from(encoded, (ch) => parseInt(ch, 17));
        }

        function infer(model, pixels) {
          if (
            pixels.length !== 64 ||
            !pixels.every((v) => Number.isFinite(v) && v >= 0 && v <= 16)
          ) {
            throw new RangeError("Expected 64 pixels, each between 0 and 16.");
          }
          const scores = model.weights.map((weights, k) =>
            weights.reduce(
              (sum, weight, i) => sum + (weight * pixels[i]) / 16,
              model.bias[k],
            ),
          );
          const max = Math.max(...scores);
          const exp = scores.map((score) => Math.exp(score - max));
          const denominator = exp.reduce((sum, v) => sum + v, 0);
          const probability = exp.map((v) => v / denominator);
          const ranking = scores
            .map((_, i) => i)
            .sort((a, b) => scores[b] - scores[a]);
          return { probability, scores, ranking, top: ranking[0] };
        }

        function explain(model, pixels, top, other) {
          if (top === other)
            throw new RangeError("Two distinct classes are required.");
          const intercept = model.bias[top] - model.bias[other];
          const values = Array.from(
            pixels,
            (v, i) =>
              (v / 16) * (model.weights[top][i] - model.weights[other][i]),
          );
          const total = values.reduce((sum, v) => sum + v, intercept);
          return { values, intercept, total };
        }

        // Scale foreground bounds to the dimensions of a typical training digit.
        // Compute coverage on a 128-square lattice and round to the 17 source levels.
        function normalize(alpha, size) {
          if (
            !Number.isInteger(size) ||
            size < 1 ||
            alpha.length !== size * size
          ) {
            throw new RangeError("Invalid square alpha mask.");
          }
          let left = size,
            right = -1,
            top = size,
            bottom = -1,
            total = 0,
            sumX = 0;
          for (let k = 0; k < alpha.length; k++) {
            const v = alpha[k];
            if (v < 16) continue;
            const x = k % size,
              y = Math.floor(k / size);
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
            total += v;
            sumX += (x + 0.5) * v;
          }
          if (total === 0 || bottom - top + 1 < size * 0.17) return null;
          const width = right - left + 1;
          const height = bottom - top + 1;
          const dstHeight = Math.min(7.9, (11 * height) / width);
          const dstWidth = clamp((7.9 * width) / height, 1.5, 5.7);
          const offsetX = clamp(
            4 - ((sumX / total - left) * dstWidth) / width,
            0,
            8 - dstWidth,
          );
          const offsetY = (8 - dstHeight) / 2;
          const out = Array(64).fill(0);
          for (let row = 0; row < 128; row++) {
            const y = Math.floor(
              (((row + 0.5) / 16 - offsetY) * height) / dstHeight + top,
            );
            if (y < top || y > bottom) continue;
            for (let col = 0; col < 128; col++) {
              const x = Math.floor(
                (((col + 0.5) / 16 - offsetX) * width) / dstWidth + left,
              );
              if (x < left || x > right) continue;
              out[(row >> 4) * 8 + (col >> 4)] += alpha[y * size + x];
            }
          }
          const result = out.map((sum) => Math.round(sum / (255 * 16)));
          return result.some(Boolean) ? result : null;
        }

        function evaluate(model) {
          const matrix = Array.from({ length: 10 }, () => Array(10).fill(0));
          let correct = 0,
            totalLoss = 0;
          const rows = model.samples.map(([id, label, code]) => {
            const pixels = decode(code);
            const result = infer(model, pixels);
            matrix[label][result.top]++;
            if (label === result.top) correct++;
            totalLoss -= Math.log(result.probability[label]);
            return {
              id,
              label,
              pixels,
              top: result.top,
              probability: result.probability[result.top],
            };
          });
          const perClass = matrix.map((row, k) => {
            const count = row.reduce((a, b) => a + b, 0);
            const predicted = matrix.reduce((a, r) => a + r[k], 0);
            return {
              count,
              predicted,
              correct: row[k],
              recall: row[k] / Math.max(count, 1),
              precision: row[k] / Math.max(predicted, 1),
              f1: (2 * row[k]) / Math.max(count + predicted, 1),
            };
          });
          const macroF1 = perClass.reduce((sum, cls) => sum + cls.f1, 0) / 10;
          return {
            rows,
            matrix,
            perClass,
            correct,
            macroF1,
            accuracy: correct / rows.length,
            logLoss: totalLoss / rows.length,
          };
        }
        return { decode, infer, explain, normalize, evaluate };
      })();

      // UCI Optical Recognition of Handwritten Digits, Alpaydin & Kaynak (1998), CC BY 4.0.
      // Derived model and one test image. See https://github.com/rafayyqureshi/inkshift/blob/main/web/DATA-CREDITS.txt
      const glyphModel = {
        seed: 42,
        trainSize: 1437,
        weights: [
          [
            0.0, -0.06138147, -0.02919893, 0.47170014, 0.0563319, -0.74981843,
            -0.63308143, -0.06943809, -0.00047058, -0.30553674, 0.14227122,
            0.63368264, 0.39457363, 0.74995202, -0.34167941, -0.07251801,
            -3.05e-6, 0.16843957, 0.76552509, -0.28671277, -1.49024794,
            0.85646072, 0.33514419, -0.01936952, -1.046e-5, 0.68735229,
            0.63548135, -1.05783217, -2.44702961, -0.06807181, 0.83084833,
            -0.00316314, 0.0, 1.02506235, 0.61015977, -1.34013213, -2.13215248,
            0.07938335, 0.62636864, 0.0, -0.0065858, 0.17376079, 1.31017666,
            -0.62344399, -1.03175292, 0.54516934, 0.23859695, -0.00067891,
            -0.02330401, -0.32525684, 0.6483527, -0.00234256, 0.55507389,
            0.39984564, -0.32450032, -0.0230224, -6.656e-5, -0.04057989,
            -0.18528534, 0.45320338, -0.21854169, -0.3572037, -0.38084512,
            -0.0782158,
          ],
          [
            0.0, -0.08299104, -0.20048284, 0.36179734, -2.35520615, 1.24981835,
            0.18424099, -0.04657301, -0.01342993, -1.32464709, -2.22996277,
            -0.34347769, 0.68552312, 0.54205932, -1.01486326, -0.03405908,
            -0.0001536, 0.3472243, -0.31709663, 3.06819879, 2.89121739,
            -0.30722854, -0.19383542, -0.01424885, -0.01083527, -0.12338428,
            0.58349725, 1.36451909, 0.68412218, 0.3723498, -0.17355983,
            -0.00031644, 0.0, 0.04669178, 0.3043182, -0.19950481, 0.52938644,
            0.07401621, -0.75681479, 0.0, -0.00153905, -0.79766591, -0.26935094,
            0.87727252, 1.06619723, -0.99789804, -1.56775057, -0.01218282,
            -0.00715509, -0.51017559, -0.52017152, 0.78940132, 1.54438893,
            -0.23362364, -0.49500305, 0.63412358, -0.00219152, -0.0612255,
            -0.80493438, -0.14062109, 0.34442372, 1.39249247, 1.20159873,
            1.16613527,
          ],
          [
            0.0, 0.1467868, 0.43536043, 0.27742406, 0.1567757, -0.34359385,
            -0.20715072, -0.01268758, -0.00254925, 1.09563759, 0.39569119,
            -0.40374729, 0.94908575, 0.04060882, -0.07574689, -0.02098847,
            0.00489299, -0.10788628, -0.62632531, -0.98953524, 0.74589023,
            -0.05043971, 0.52259097, -0.00032077, -5.36e-6, -0.69068022,
            -2.51477897, -2.31187815, -0.86878101, 0.07085587, -0.01094444,
            -2.061e-5, 0.0, -0.5642772, -1.72589525, -0.64092502, 0.00116024,
            -1.23463058, -0.97596656, 0.0, -4.313e-5, 0.38772921, 0.36730148,
            2.07317943, -1.11045284, -1.90069661, -0.89845264, 0.02446718,
            0.02074244, 0.58305458, 0.467345, 2.28608962, 1.54397878,
            1.55597658, 0.69479829, 0.20305876, 0.00696814, 0.24882252,
            0.7149161, 0.3604226, 0.27355691, 1.46994634, 1.76106934,
            0.54387075,
          ],
          [
            0.0, 0.29818501, -0.38826224, 0.44284091, 2.1040622, 0.85194868,
            0.04341507, -0.02198063, -0.01135956, 0.55302239, 0.71814503,
            0.1169655, 0.56036947, 0.81228026, 0.81571885, -0.05250039,
            -0.00386575, -0.16886905, -2.11888834, -2.00884865, 0.72216809,
            -0.70353296, -0.05919236, -0.0116098, -4.3e-6, -0.71762272,
            -2.25996558, -0.44585261, 1.19584692, -2.19768024, -1.30778865,
            -9.87e-6, 0.0, -0.43388663, -0.9623655, 0.06252694, 0.90300083,
            -0.09286335, -0.16280081, 0.0, -1.05e-6, -0.19206411, -1.49772582,
            -2.21030431, 0.47547333, 1.36012529, 1.36805018, -0.0172538,
            -0.00011986, -0.18093355, -0.18934951, -1.1161795, 0.36644659,
            0.96206135, 1.46429974, -0.31013725, -3.906e-5, 0.20582499,
            0.90781441, 0.46573919, 0.36062611, 0.18754781, -0.09984285,
            -0.54926168,
          ],
          [
            0.0, -0.1242675, -0.81973428, -2.11409903, -1.31622823, -1.88854842,
            -0.98792251, 0.13697779, -0.00163542, 0.02892599, -1.00889264,
            -1.16822651, -1.56471234, -1.36527753, -0.72059904, 0.03860072,
            -8.62e-6, -0.02142768, 0.51400404, 0.46046157, 0.08816917,
            0.11017533, -0.06124761, 0.18601774, 0.01928328, 0.58177411,
            1.59626057, -0.17067101, -0.08953392, 0.10187371, 1.73398967,
            0.03763015, 0.0, 1.00075862, 0.88040379, -0.29776599, 0.93800223,
            1.20150808, 1.36632774, 0.0, 0.01640242, 1.86477679, 0.00028365,
            1.90546889, 1.41104098, 0.20720438, 0.11238867, -0.00555286,
            0.03490411, 0.73455143, -0.84162743, 0.05531996, 0.27033036,
            -1.58431995, -1.29462861, -0.04077599, -0.00038722, -0.09394202,
            -0.48566599, -1.42935637, -0.886335, -1.44901901, -0.49298618,
            -0.0390187,
          ],
          [
            0.0, 0.38820459, 1.95631506, -0.36163919, 0.40960916, 1.63179252,
            1.48798051, -0.24685899, 0.00234575, 0.08493507, 1.10628049,
            0.88045522, 0.00930221, -0.93203886, -0.0842864, -0.14042838,
            -6.635e-5, 0.26746725, 0.82409262, 0.21244454, -2.09718066,
            -2.30057153, -1.93315231, -0.04994658, -0.00697675, 0.86182839,
            1.3955342, -0.19424548, 1.11178672, -0.49099021, -1.0881944,
            -0.00076456, 0.0, 0.0558598, 0.63812337, -0.65769384, -0.8415265,
            0.24165781, 0.77801664, 0.0, -6.543e-5, -0.85629999, -1.51070107,
            -0.8325064, -0.49503462, 0.5686507, 0.19596086, -0.00218774,
            -6.856e-5, -0.10718891, -0.38071943, -0.55247616, 0.17494483,
            -0.12414348, -0.94466395, -0.05100262, -1.426e-5, 0.3641824,
            1.88211907, 1.12943726, 0.10076409, -0.47730343, -1.02708804,
            -0.22723867,
          ],
          [
            0.0, -0.08395452, -0.9792798, -0.34602225, -0.15567657, -1.08161491,
            -0.17862534, -0.00186028, -0.0003362, -0.73798768, -0.66504473,
            -0.03451173, -1.39611596, -1.37876254, -0.18641995, -0.01227798,
            -3.23e-6, -0.66030177, 0.56860783, 0.28694362, -1.60318899,
            -2.33855537, -0.38805305, -0.01202689, -0.00043321, 0.35576455,
            0.42494204, 0.31394179, -0.33278252, -0.29290972, -0.81396084,
            -0.00171598, 0.0, 0.75713003, 1.04037152, 0.80209931, 0.20473646,
            0.05571276, 0.28902087, 0.0, -0.00779218, -0.26872782, 2.34065667,
            0.7442804, 0.17875526, 0.30233136, 1.135789, 0.02506945, -0.0116532,
            -0.49299629, 0.81127201, 0.67272074, -0.7399747, 1.18962403,
            0.95025055, -0.42957961, -1.471e-5, -0.08848548, -0.91208447,
            -0.50062064, 0.00463385, 1.41849119, 0.10338375, -0.41400655,
          ],
          [
            0.0, 0.06859445, 0.29261936, 0.43135984, 0.58139453, 0.50981904,
            1.14195353, 0.43042949, -0.00018293, 0.2333403, 0.19514086,
            0.39361342, 1.62053106, 0.06015014, 0.29903847, 0.42869035,
            -3.379e-5, -0.71653832, -1.71392795, -0.99738771, 0.07259532,
            0.56117161, 0.77214009, 0.03868632, -0.00033488, -0.86213173,
            -0.46217251, -1.44117649, 0.0134421, 1.04627098, 0.88195,
            -0.01484934, 0.0, 0.24299171, 0.09382212, -0.05105805, 0.66424592,
            1.24305735, 0.90544405, 0.0, -0.00022997, -0.04156037, 0.09268863,
            0.70975778, 0.28370578, -0.00782406, -0.12060086, -0.00050239,
            -0.00171311, -0.23574399, -0.36630561, 0.39377944, -1.50179218,
            -2.28961867, -0.61357977, -0.01680096, -0.00042862, -0.09730294,
            0.09609476, -0.86554529, -1.91431799, -1.80514542, -0.46011093,
            -0.03502684,
          ],
          [
            0.0, -0.24324555, 0.0784748, -0.57396018, 0.09302107, 0.08462048,
            -1.10422194, -0.06267776, 0.03302772, -0.32498427, 0.57629178,
            -0.47881261, -0.89156804, 1.13436535, 0.5555102, -0.05192315,
            -6.5e-5, 0.48824006, 1.22013947, 0.03297128, -0.06586714,
            1.04095025, 0.50003636, -0.02077398, -0.00063765, -0.37003889,
            -0.46983774, 1.92984816, -0.10357305, -0.04976631, -0.56790145,
            -0.0014222, 0.0, -0.78209351, -0.29250691, 1.58443975, 0.83731336,
            -1.4156972, -1.79487202, 0.0, -0.00014553, -0.01549249, 1.50887575,
            0.8480773, 0.7247236, 0.89760302, -0.1606375, -0.01100312,
            -0.0116057, 0.24315336, 0.9916603, -1.51997338, -1.45411394,
            0.68454526, 0.35290456, -0.06471611, -0.00381754, -0.14008813,
            -1.51792738, 0.19494926, 1.41170174, -0.21645822, -0.63660207,
            -0.23692703,
          ],
          [
            0.0, -0.30593077, -0.34581156, 1.41059836, 0.42591639, -0.26442347,
            0.25341185, -0.10533094, -0.0054096, 0.69729444, 0.77007957,
            0.40405905, -0.36698889, 0.33666302, 0.75332742, -0.0825956,
            -0.0006936, 0.40365192, 0.88386917, 0.22146458, 0.73644453,
            3.1315702, 0.50556914, -0.09640766, -4.54e-5, 0.27713852,
            1.07103939, 2.01334687, 0.83650219, 1.50806793, 0.5155616,
            -0.01536801, 0.0, -1.34823697, -0.5864311, 0.73801383, -1.10416651,
            -0.15214443, -0.27472375, 0.0, -2.7e-7, -0.25445611, -2.34220501,
            -3.49178163, -1.5026558, -0.97466538, -0.30334408, -0.00017499,
            -2.702e-5, 0.2915358, -0.62045652, -1.00633947, -0.75928254,
            -0.56034713, 0.21012257, 0.0988526, -8.65e-6, -0.29720595,
            0.30495322, 0.33239168, 0.52348825, -0.16334804, 0.03142338,
            -0.13031076,
          ],
        ],
        bias: [
          0.28662349, -3.76673251, 0.18514591, 0.13807961, 5.12567693,
          -0.55748994, 0.01779488, 2.37605166, -1.52870221, -2.27644782,
        ],
        metrics: {
          accuracy: 0.9611111111111111,
          macroF1: 0.9606081597120278,
          logLoss: 0.12710453231431257,
          matrix: [
            [35, 0, 0, 0, 1, 0, 0, 0, 0, 0],
            [0, 32, 0, 1, 0, 0, 1, 0, 2, 0],
            [0, 0, 35, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 37, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 36, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 37, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 35, 0, 1, 0],
            [0, 0, 0, 0, 0, 0, 0, 36, 0, 0],
            [0, 4, 0, 0, 0, 0, 0, 1, 30, 0],
            [0, 0, 0, 0, 2, 0, 0, 0, 1, 33],
          ],
        },
        samples: [
          [
            1390,
            3,
            "009gg7000df9cf000540dd00000bg500000bga3000004cd000711ce0009gge50",
          ],
        ],
      };

      const x = GlyphEngine.decode(glyphModel.samples[0][2]),
        steps = Core.plan(glyphModel, x, 8, GlyphEngine.infer),
        last = steps.at(-1).top;
      return [last === 8, steps.length + " edits · predicted " + last];
    },
    bolbridge: () => {
      const Core = (() => {
        function mask(s) {
          return s
            .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]")
            .replace(/(?:\+?\d[\d ()-]{5,}\d)/g, "[number]")
            .replace(/#[A-Z\d-]{3,}/gi, "[reference]");
        }
        function split(s) {
          const rows = s
            .split(
              /(?:[!?;\n]+|\.\s+|,\s+|\s+(?:and|also|plus|aur|lekin|magar|but|or phir)\s+)/i,
            )
            .map((t) => t.trim())
            .filter((t) => /[A-Za-z]/.test(t));
          if (
            !rows.length ||
            rows.length > 30 ||
            rows.some((t) => t.length > 800)
          )
            throw Error("Use 1 to 30 short requests in English or Roman Urdu.");
          return rows;
        }
        function group(rows, routes) {
          const batches = {};
          for (let r of rows) {
            let key = routes[r.label]?.[2] ?? "Manual review";
            (batches[key] ??= []).push(mask(r.text));
          }
          return batches;
        }
        return { mask, split, group };
      })();

      const n = Core.split("Card charge hua aur parcel nahi aya").length,
        m = Core.mask("#RQ234");
      return [n === 2 && m === "[reference]", n + " requests · " + m];
    },
    "rover-rescue": () => {
      const Core = (() => {
        function route(grid, w, start, goal) {
          const n = grid.length,
            dist = Array(n).fill(Infinity),
            prev = [],
            queue = new Set([start]),
            penalty = 4 * n + 1;
          dist[start] = 0;
          while (queue.size) {
            let a = [...queue].reduce((a, b) => (dist[a] < dist[b] ? a : b));
            queue.delete(a);
            if (a === goal) break;
            for (let b of [a - w, a + w, a - 1, a + 1]) {
              if (
                b < 0 ||
                b >= n ||
                (Math.abs(a - b) === 1 &&
                  Math.floor(a / w) !== Math.floor(b / w))
              )
                continue;
              let cost =
                dist[a] +
                (grid[b] === "rock" ? penalty + 1 : grid[b] === "pond" ? 4 : 1);
              if (cost < dist[b]) {
                dist[b] = cost;
                prev[b] = a;
                queue.add(b);
              }
            }
          }
          const path = [goal];
          while (path[0] !== start) path.unshift(prev[path[0]]);
          return {
            path,
            repairs: path.filter((i) => grid[i] === "rock"),
            cost: dist[goal] % penalty,
          };
        }
        return { route };
      })();

      const r = Core.route(
        ["grass", "rock", "grass", "grass", "grass", "grass"],
        3,
        0,
        2,
      );
      return [
        r.repairs.length === 0 && r.path.length === 5,
        r.path.length - 1 + " steps · " + r.repairs.length + " repairs",
      ];
    },
    flipfield: () => {
      const Core = (() => {
        function search(scores, predict, point, lock) {
          const [x, y] = point,
            positive = predict(point) >= 0.5;
          let dist = Infinity,
            found = null;
          function visit(a, b, s) {
            let d = Math.hypot(x - a, y - b);
            if (d >= dist || a < -1 || b < -1 || a > 1 || b > 1) return;
            if ((s ?? predict([a, b])) >= 0.5 !== positive) {
              dist = d;
              found = [a, b];
            }
          }
          for (let i = 0; i <= 70; i++) {
            let v = i / 35 - 1;
            if (lock === 1) visit(x, v);
            else if (lock === 2) visit(v, y);
            else
              for (let j = 0; j <= 70; j++)
                visit(j / 35 - 1, v, scores[i * 71 + j]);
          }
          if (!found) return null;
          let [a, b] = found;
          for (let i = -6; i <= 6; i++)
            for (let j = -6; j <= 6; j++)
              visit(lock === 1 ? x : a + i / 210, lock === 2 ? y : b + j / 210);
          return { found, dist, score: predict(found) };
        }
        return { search };
      })();

      const r = Core.search([], (p) => p[0] * 0.5 + 0.5, [-0.3, 0.2], 2);
      return [
        Math.abs(r.dist - 0.3) < 0.001,
        r.dist.toFixed(3) + " units to flip",
      ];
    },
    "parcel-rescue": () => {
      const Core = (() => {
        function dispatch(routes, pickup, depot, speed, deadline) {
          const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / 32,
            options = [];
          routes.forEach((route, id) => {
            let before = 0;
            route.forEach((a, i) => {
              let b = route[i + 1] || depot,
                first = dist(a, pickup),
                extra = first + dist(pickup, b) - dist(a, b),
                eta = ((before + first) * 60) / speed;
              options.push({ id, i, a, b, extra, eta, ok: eta <= deadline });
              before += dist(a, b);
            });
          });
          return options.sort(
            (u, v) =>
              Number(v.ok) - Number(u.ok) ||
              (u.ok ? u.extra - v.extra : u.eta - v.eta) ||
              u.eta - v.eta,
          );
        }
        return { dispatch };
      })();

      const r = Core.dispatch(
        [
          [
            [0, 0],
            [64, 0],
          ],
        ],
        [32, 0],
        [32, 64],
        60,
        2,
      )[0];
      return [
        r.eta === 1 && r.extra === 0,
        "ETA " + r.eta + " min · +" + r.extra + " km",
      ];
    },
    clausewake: () => {
      const Core = (() => {
        function compare(a, b, tokenize) {
          const split = (s) =>
            s
              .trim()
              .split(/\n+|(?<=[.!?])\s+/)
              .map((x) => x.trim())
              .filter(Boolean);
          const old = split(a),
            now = split(b);
          if (
            !old.length ||
            !now.length ||
            Math.max(old.length, now.length) > 90
          )
            throw Error("Enter 1 to 90 sentences in each version.");
          const features = (s) =>
              new Set(
                tokenize(s.toLowerCase().replace(/\d+/g, " ")).filter(
                  (t) => !["not", "no", "never"].includes(t),
                ),
              ),
            x = old.map(features),
            y = now.map(features);
          let edges = [],
            used = new Set(),
            assigned = new Map();
          x.forEach((xs, i) =>
            y.forEach((ys, j) => {
              let score =
                old[i] === now[j]
                  ? 1.01
                  : (2 * [...xs].filter((t) => ys.has(t)).length) /
                    Math.max(1, xs.size + ys.size);
              if (score >= 0.32) edges.push({ i, j, score });
            }),
          );
          for (let { i, j } of edges.sort((a, b) => b.score - a.score))
            if (!assigned.has(i) && !used.has(j)) {
              assigned.set(i, j);
              used.add(j);
            }
          const nums = (s) =>
              (s.match(/[$£€]?\d[\d,]*(?:\.\d+)?%?/g) || []).join(", "),
            neg = (s) =>
              /\b(no|not|never|cannot|forbidden|prohibited|excluded)\b|n['’]t\b/i.test(
                s,
              );
          return [
            ...old.map((before, i) => {
              let j = assigned.get(i),
                after = now[j],
                changes = [];
              if (after == null) changes.push("Removed");
              else {
                if (nums(before) !== nums(after))
                  changes.push(
                    "Numbers · " +
                      (nums(before) || "none") +
                      " → " +
                      (nums(after) || "none"),
                  );
                if (neg(before) !== neg(after)) changes.push("Polarity flag");
                if (!changes.length && before !== after)
                  changes.push("Wording");
                if (i !== j) changes.push("Line " + (i + 1) + " → " + (j + 1));
              }
              return { before, after, changes };
            }),
            ...now.flatMap((after, i) =>
              used.has(i) ? [] : [{ after, changes: ["Added"] }],
            ),
          ];
        }
        return { compare };
      })();

      const rows = Core.compare(
        "Return items within 30 days.",
        "Return items within 14 days.",
        (s) => s.toLowerCase().split(/\s+/),
      );
      return [rows[0].changes[0]?.includes("30 → 14"), rows[0].changes[0]];
    },
    bufferline: () => {
      const Core = (() => {
        function simulate(demand, start, days, delivery, stock) {
          let balance = stock,
            min = stock,
            first = null;
          const rows = demand.map((units, i) => {
            const paused = i >= start && i < start + days;
            balance += (paused ? 0 : delivery) - units;
            min = Math.min(balance, min);
            if (first === null && balance < 0) first = i;
            return { units, paused, balance };
          });
          return { rows, first, extra: Math.max(0, -min) };
        }
        return { simulate };
      })();

      const x = Core.simulate([10, 20, 10], 0, 2, 10, 9);
      return [x.extra === 21, x.extra + " extra units needed"];
    },
    shiftglass: () => {
      const Core = (() => {
        function explain(a, b, c, d, oldShare, share) {
          const base = a * oldShare + b * (1 - oldShare),
            fixed = c * oldShare + d * (1 - oldShare),
            now = c * share + d * (1 - share),
            delta = now - base;
          return {
            base,
            fixed,
            now,
            delta,
            within: fixed - base,
            mix: now - fixed,
            threshold: c === d ? null : (base - d) / (c - d),
            flip: (c - a) * delta < -1e-8 && (d - b) * delta < -1e-8,
          };
        }
        return { explain };
      })();

      const r = Core.explain(12, 3, 14, 4, 0.75, 0.2);
      return [r.flip, "Total " + r.delta.toFixed(2) + " percentage points"];
    },
  };
  const products = [
    {
      slug: "prism-score",
      name: "Prism Score",
      area: "Photo sonification",
      desc: "Turn a picture into a melody. Paint bright strokes over the scene to rewrite the notes, then save your own WAV.",
      tests: 15,
      site: "https://prism-score-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/prism-score",
      sample:
        "A high-contrast edge at row 8 should produce 48 notes at that pitch.",
    },
    {
      slug: "taptrace",
      name: "TapTrace",
      area: "Rhythm retrieval",
      desc: "Tap a rhythm from memory. Find its closest matches inside a recording, even when the tempo changes.",
      tests: 11,
      site: "https://taptrace-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/taptrace",
      sample:
        "Search a synthetic recording for the same five taps at three tempos.",
    },
    {
      slug: "inkshift",
      name: "Inkshift",
      area: "Model explanations",
      desc: "Edit a digit pixel by pixel. Pick the number you want the model to see and watch it find a route to that prediction.",
      tests: 10,
      site: "https://inkshift-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/inkshift",
      sample:
        "Move a held-out handwritten 3 toward target 8 using the bundled model.",
    },
    {
      slug: "bolbridge",
      name: "BolBridge",
      area: "Bilingual triage",
      desc: "Turn mixed English and Roman Urdu into a handoff for each support team. Mask common identifiers before exporting.",
      tests: 11,
      site: "https://bolbridge-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/bolbridge",
      sample:
        "Split “Card charge hua aur parcel nahi aya” and mask a sample reference.",
    },
    {
      slug: "rover-rescue",
      name: "Rover Rescue",
      area: "Robot planning",
      desc: "Draw a maze around a trapped rover. See which walls it needs removed and replay the cheapest escape.",
      tests: 10,
      site: "https://rover-rescue-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/rover-rescue",
      sample:
        "A blocked shortcut has a four-step detour. The rover should avoid breaking walls.",
    },
    {
      slug: "flipfield",
      name: "Flipfield",
      area: "Counterfactual search",
      desc: "Drop a probe on a trained model. See the nearest move that flips its vote and where the other models disagree.",
      tests: 8,
      site: "https://flipfield-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/flipfield",
      sample:
        "For a straight boundary at X = 0, start at −0.3 and keep Y fixed.",
    },
    {
      slug: "parcel-rescue",
      name: "Parcel Rescue",
      area: "Dynamic dispatch",
      desc: "Place an urgent pickup between moving couriers. Find the cheapest insertion and see who can still make the deadline.",
      tests: 7,
      site: "https://parcel-rescue-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/parcel-rescue",
      sample: "Insert a pickup halfway along a 2 km route at 60 km/h.",
    },
    {
      slug: "clausewake",
      name: "Clausewake",
      area: "Revision alignment",
      desc: "Paste two versions of a policy. Follow a promise across edits and catch changed deadlines, amounts or reversals.",
      tests: 13,
      site: "https://clausewake-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/clausewake",
      sample:
        "Compare two identical return clauses with a deadline of 30 and 14 days.",
    },
    {
      slug: "bufferline",
      name: "Bufferline",
      area: "Demand simulation",
      desc: "Simulate a missed shipment against a forecast. Find the smallest reserve that covers the modeled disruption.",
      tests: 17,
      site: "https://bufferline-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/bufferline",
      sample:
        "Start with 9 units. Miss two deliveries against demand of 10, 20 and 10.",
    },
    {
      slug: "shiftglass",
      name: "Shiftglass",
      area: "Cohort attribution",
      desc: "Find a case where every group improves but the total drops. Separate the effect of performance from a change in mix.",
      tests: 8,
      site: "https://shiftglass-rafay.netlify.app/",
      repo: "https://github.com/rafayyqureshi/shiftglass",
      sample:
        "Raise both conversion rates while shifting traffic toward the lower-rate group.",
    },
  ];
  const report = byId("lab-report"),
    pick = byId("lab-tabs"),
    modal = byId("lab-demo"),
    frame = byId("lab-frame");
  const cache = new Map();
  let current = 0;
  function select(i) {
    current = i;
    const p = products[i];
    for (const b of pick.querySelectorAll("button"))
      b.setAttribute("aria-pressed", String(+b.dataset.index === i));
    byId("lab-field").textContent =
      p.area + "   /   " + p.tests + " project tests";
    byId("lab-product").textContent = p.name;
    byId("lab-desc").textContent = p.desc;
    byId("lab-site").href = p.site;
    byId("lab-repo").href = p.repo;
    byId("lab-image").src = studio + "live/" + p.slug + ".webp";
    byId("lab-image").alt = p.name + " workspace";
    byId("lab-sample").textContent = p.sample;
    byId("lab-result").textContent =
      cache.get(i)?.summary || "Ready for a local check";
  }
  function verify(i) {
    let result;
    try {
      const [ok, detail] = cases[products[i].slug]();
      result = { ok, summary: (ok ? "Pass · " : "Check failed · ") + detail };
    } catch {
      result = { ok: false, summary: "Could not complete the check." };
    }
    cache.set(i, result);
    if (i === current) byId("lab-result").textContent = result.summary;
    return result;
  }
  function preview() {
    const p = products[current];
    byId("lab-modal-title").textContent = p.name;
    byId("lab-standalone").href = p.site;
    frame.title = p.name + " live demo";
    frame.src = studio + "live/" + p.slug + "/";
    modal.showModal();
  }
  byId("lab-preview").onclick = preview;
  byId("lab-exit").onclick = () => modal.close();
  modal.onclose = () => frame.removeAttribute("src");
  byId("lab-single").onclick = () => verify(current);
  byId("lab-all").onclick = () => {
    report.replaceChildren();
    let passed = 0;
    products.forEach((p, i) => {
      const r = verify(i),
        item = document.createElement("span"),
        b = document.createElement("b");
      if (r.ok) passed++;
      else b.className = "fail";
      b.textContent = p.name + "   ";
      item.append(b, document.createTextNode(r.summary));
      report.append(item);
    });
    byId("lab-all").textContent =
      "Run again · " + passed + "/" + products.length + " passed";
  };
  pick.onclick = (e) => {
    const b = e.target.closest("button");
    if (b) select(+b.dataset.index);
  };
  select(0);
})();
