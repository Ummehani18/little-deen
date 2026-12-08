# 🌙 Little Deen

### Turning Screen Time into Deen Time

**Little Deen** is an Islamic learning application for children, designed to make digital experiences more meaningful through engaging, age-appropriate Islamic education.

The goal is to create a welcoming digital space where children can learn about Islam, explore Islamic stories, understand daily duas, discover the Quran, and develop good manners.

## Web Route Smoke Test

Run the Home and Explore development-server checks with:

```bash
npm ci
npx playwright install chromium
npm run test:web-smoke
```

To also check the production web export, run:

```bash
npm run test:web-export
```

The production check builds with `npx expo export --platform web --output-dir dist`,
serves that export locally, and cold-loads `/` and
`/explore` in separate browser contexts. Both checks verify server-rendered
HTML and hydrated content, and fail on hydration warnings, uncaught browser
exceptions, or failed local assets. Set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to use a locally installed Chromium
executable instead of Playwright's downloaded browser.

## ✨ Our Vision

To transform passive screen time into purposeful learning by making Islamic education accessible, engaging, and meaningful for children.

## 🎯 What We're Building

- 📖 **Story Garden** – Explore Islamic stories and lessons.
- 📚 **Quran Corner** – Discover Quranic learning.
- 🤲 **Dua Garden** – Learn everyday duas and their meanings.
- 🧠 **Knowledge Quest** – Interactive Islamic quizzes.
- 🌱 **Adab Adventures** – Learn Islamic manners and good character.
- ⭐ **Learning Journey** – Encourage consistency through learning milestones.
- 👨‍👩‍👧 **Parent Corner** – Parent-managed profiles and learning experiences.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Mobile App | React Native, TypeScript, Expo |
| Backend | Java 21, Spring Boot |
| Database | PostgreSQL |
| ORM | Spring Data JPA, Hibernate |
| API | REST APIs |
| State Management | Zustand |
| Infrastructure | Docker |
| Version Control | Git & GitHub |

## 🌿 Our Principles

- Authentic and carefully reviewed Islamic content.
- Age-appropriate learning experiences.
- Child safety and parental involvement.
- Privacy-conscious design.
- Meaningful learning rather than excessive screen time.
- Respectful presentation of Islamic teachings.

## 🚧 Project Status

<escape>**Early Development — Initial Setup**</escape>

Little Deen is currently in its initial development stage. The project vision, core features, and technology stack are being established before implementation begins.

## 🤝 Contributions

Ideas, suggestions, feedback, and contributions are welcome as the project grows.

## 📜 License

License to be decided.

---

**Little Deen — Small steps towards a meaningful Deen journey.** 🌙
