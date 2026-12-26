# Rafay Qureshi · Software engineering portfolio

[View portfolio](https://rafay-qureshi.netlify.app/) · [GitHub profile](https://github.com/rafayyqureshi)

Two engineering projects, three examples of client work and a browser-based simulation. The site uses semantic HTML, responsive CSS and vanilla JavaScript.

## Explore the projects

- **[AIS Stream](https://github.com/rafayyqureshi/aisstream)** processes vessel reports and calculates closest approach. Move the slider in the portfolio to see two simulated vessels pass 0.50 km apart at minute 15. The example uses synthetic data and runs independently of the Flask API.
- **[EmotionSense2](https://github.com/rafayyqureshi/EmotionSense2)** compares BERT and GPT classifiers for six emotions. The [training figure](https://github.com/rafayyqureshi/EmotionSense2/blob/main/results/BERT_Emotion_Classifier_training_curves.png) shows one BERT experiment.

The client section includes screenshots of Creventa, Kokobeo and BuyCondo.sg. Their live sites may have changed since the captures.

## Local preview

Run these commands from the repository root with Python 3 installed.

```sh
python3 build.py
python3 -m http.server 8080 --directory dist
```

Open [localhost](http://localhost:8080). The build recreates `dist/` using local assets. The live site uses a manual Netlify deployment. Publish the contents of `dist/` after each change. Set `STUDIO_PUBLIC_EMAIL` to display a public contact link. If omitted, visitors can still reach the GitHub profile.
