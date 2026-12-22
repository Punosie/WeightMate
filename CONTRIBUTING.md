# Contributing

Thanks for helping. Small, focused changes are the easiest to review.

1. For anything bigger than a fix, open an issue first so we can agree on it.
2. Fork the repository and follow "Run it on your computer" in the [README](README.md).
3. Make your change with a test that fails without it.
4. Run `npm run lint` and `npm test` in each folder you changed. For changes people can see, also run the browser tests.
5. Open a pull request that says what changed and why. Add screenshots for visual changes.

## Good to know

- A new or changed API field needs its schema updated in the app, the API and `shared/contract-cases.json`.
- What one person can see of another is decided in `Backend/src/services/groups.js`. Changes there need a test for each sharing level.
- Write for people: plain words, sentence case, no guilt about weight or missed days.
- Never put real weights, email addresses or keys in issues, tests or screenshots.
