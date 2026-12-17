# Setup

1. Copy all files (including `.github/`) into the root of the public GitHub profile repository `levayy45/levayy45`. If it does not exist, create it with the same name as the account.
2. Edit `profile/config.json`: verify role, dates, location, stack, and project descriptions. Set the four repository URLs and the missing social URLs. Email uses `mailto:you@example.com`. Blank links remain unlinked and clearly marked. For the portrait, leave `photo` empty to use the fetched GitHub avatar, or set a repository-relative path to a face-cropped image and add that image to your repo. The sample header uses a silhouette because there was no photo.
3. Install Node 22+ and run `npm ci`. The lockfile pins all versions; it was assembled from existing package metadata and passes an offline npm dry run, but the network-blocked environment could not perform a clean install. If npm reports a lock mismatch, run `npm install --package-lock-only` and then `npm ci`; commit the updated lock.
4. Optionally run `GITHUB_TOKEN=your_token npm run fetch` locally (never commit the token). Otherwise the render uses the clearly labeled deterministic sample data.
5. Run `npm run render`, `npm run check`, and `npm run preview`. Open http://127.0.0.1:4173. The standalone `preview.html` also opens without a server. It is a snapshot; rebuild it after updating the cards.
6. Commit and push the files yourself. Run the **Update profile cards** workflow under Actions to populate live data. It uses the built-in token and writes only README and cards. If repo/organization permissions restrict GraphQL access or commits, check the workflow log and Actions permissions.

## Data definitions

Commits, PRs, issues and contributions use GitHub's trailing 365-day contribution collection as visible to the token. Stars are received across owned public repositories, repos are public owned repositories, language percentages are the bytes of non-fork public owned repositories (rounded by largest remainder), and followers are stored in JSON. Current streak can end yesterday if today is still empty. Longest streak is within the displayed year, not all-time.

## Verification and limitations

All 32 SVGs were rendered with the real local JetBrains Mono font, a local Simple Icons glyph set (with line icons where unavailable), and local fontTools subsetting in the offline QA adapter. In normal operation the renderer uses the pinned `sharp`, `simple-icons`, and `subset-font` dependencies. No adapter or font file is required in the repo. The local preview was served over HTTP and loaded in Chromium; XML, SVG parsing, embedded glyph coverage and README references were checked. GitHub's own image proxy behavior and actual GraphQL authentication could not be tested here. GitHub may cache SVG images or apply different animation handling. Nothing was pushed.
