# Meow Model Story · 大模型物语

[简体中文](README.md) · **English**　|　[**Play in your browser**](https://catoneone.github.io/meow-model-story/?lang=en)　|　[Issues](https://github.com/catoneone/meow-model-story/issues)

**Four founders, one cat, zero GPUs.** It’s December 2022. How would you run an AI startup?

Play in **English or Simplified Chinese**. Switch languages on the title screen or in Settings without starting over. The links here open the English version.

[![Four founders at work and an orange cat asleep in the San Francisco office. Click to play.](docs/office-en.jpg)](https://catoneone.github.io/meow-model-story/?lang=en)

You’ve just rented two A100s. Lin Che wants one to remove duplicates from the training data. Put both on the training run and you could ship sooner. Spare one for research and you’ll get more control over how much code goes into the next model. Rent comes due at the end of the month. Your first customer still hasn’t signed.

**Meow Model Story** is a single-player, pixel-art management sim about building a large language model (LLM) company in Hangzhou or San Francisco. Real industry events inspire the timeline. The characters, companies, finances and benchmark scores are fictionalized. Training and evaluation run as simulations in your browser, with no GPU rentals or paid API calls.

## Decisions you’ll make

- **Split your team and compute budget.** Choose a model size, a dataset and a GPU allocation. Research competes for the same people and hardware. In the lab, adjust the learning rate and watch the loss curve respond.
- **Decide when to go public with a score.** Benchmarks cost GPU hours. Keep a result private or publish it. A first-place finish can bring in customer leads and improve your next funding offer.
- **Hire through relationships.** A senior hire might bring former teammates along. Interview candidates, pick department leads and decide whether to spend your newly free evenings pitching investors or going home on time.
- **Choose when to walk away.** Cash out or bet the company on the next generation of models. If your AI learns to improve itself, who gets the final say on deployment?

## Your first month

[Launch the game](https://catoneone.github.io/meow-model-story/?lang=en) and follow the highlighted controls. Here’s a quick guide to the opening screens.

| On screen | What to do |
| --- | --- |
| New Game | Start a new game. Pick a city and a founder background, then name your company. |
| New to AI | Choose this for in-game explanations of technical terms. |
| Start Company | Meet your co-founders and move into your first office. |
| GPUs | Rent your first GPUs. |
| Train | Start a training run. The tutorial offers a one-billion-parameter model (1B). |
| R&D | Reserve staff and GPU time for your first research project. |
| Plan · End Month | Plan your schedule, then end the month to see progress and expenses. |
| Continue | Resume your automatic save from the title screen. |

Saves are local to the current browser and site. Switching languages keeps your progress. Saves do not sync across devices or browsers. The Settings menu also has a separate manual save slot.

Run `npm run build:international` to create an English-first build in `sites/international/dist`. Add `?lang=zh` to open the Chinese edition. Saves stay on the site where you started playing.

## Run locally

With Node.js 24 and npm installed, run these commands from the root of your clone.

```sh
npm ci
npm run build
```

Open the generated `index.html` in a browser. For a local development server, run `npm run dev`.

To try the web edition (喵算手记) shown above, run the following after installing dependencies.

```sh
npm run build:web
npx --yes serve sites/meow-model-story/dist
```

Open the URL printed by the server. This edition loads its assets over HTTP. The repository excludes prebuilt releases, personal saves and account credentials.

## Development and testing

| Path | What’s inside |
| --- | --- |
| [src/game.ts](src/game.ts) · [src/training.ts](src/training.ts) | Monthly accounting, compute allocation and model training |
| [src/roadmap.ts](src/roadmap.ts) · [src/research-plan.ts](src/research-plan.ts) | Goals and research timelines |
| [src/world.ts](src/world.ts) · [src/stories.ts](src/stories.ts) | Relationships, schedules and narrative events |
| [src/coach.ts](src/coach.ts) · [src/lessons.ts](src/lessons.ts) | Guided tutorials |
| [design/keepsake/](design/keepsake/) | Web edition UI and build scripts |
| [tests/](tests/) | Simulation rules and browser playthroughs |

Run `npm run check` for type checking and unit tests. For the tutorial playthrough, install Chrome, run `npm run build`, then run `node tests/coach.mjs`. The script also accepts the URL of a locally served web build. Run `node tests/language.mjs` to check both languages and save compatibility.

Share a story from your run or report a bug in [Issues](https://github.com/catoneone/meow-model-story/issues). For bugs, please include the in-game month, founder background, steps and expected outcome. Leave out personal information.

## License

The code is available under the [MIT License](LICENSE). The bundled artwork is licensed only for personal, non-commercial local play. The project name and logos are reserved. Before publishing a derivative build, replace the artwork and branding or obtain separate permission. See the [artwork and branding terms](ASSETS.md#artwork-and-branding).
