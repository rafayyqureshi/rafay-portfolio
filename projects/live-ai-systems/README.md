# Live AI Systems

Open index.html in a current browser. All code, parameters and styles are included. No API keys, external scripts or downloads are needed after opening the file. A run starts when you press the primary button.

## Neural Field Studio

Paint a 36×36 binary field, or select a preset. Train two tanh MLPs with Adam using identical batches of 40. Compare coordinates against a coordinate-plus-Fourier encoder on a held-out spatial mask. The encoded model has more trainable weights. Drawing resets both experiments.

## Robot Localization

Track a simulated robot using a bootstrap particle filter with log-domain likelihoods, effective sample size and systematic resampling. Compare cumulative position RMSE against biased odometry. Sensor blackout, Gaussian noise and particle count are adjustable. Separate seeded streams make the comparison repeatable.

## Reference runs

On the default orbit at 600 steps, held-out IoU was 0.0% for coordinates and 86.1% with Fourier features. The default 240-tick robotics replay with 512 particles, 0.55 m range noise and uninterrupted observations yielded 0.22 m filter RMSE versus 2.16 m for motion only. These are results on the bundled experiment settings.

Run `node verify.cjs` for numerical regression checks.
