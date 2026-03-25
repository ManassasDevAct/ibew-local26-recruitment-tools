# IBEW Local 26 Recruitment Tools

Static website for recruitment events, hosted on GitHub Pages.

## Focus (V1)
- Residential Trainee Program progression
- Clear wage progression (Current and 6/1/2026)
- Recruiter-friendly explanations for trade shows and job fairs

## Structure
- `docs/` is the publish folder for GitHub Pages.
- Wage and progression data lives in `docs/data/wages.json`.

## Local Preview
Open `docs/index.html` in a browser, or use a local static server.

## Deploy on GitHub Pages (Project Site)
1. Push this repository to GitHub.
2. In repository settings, go to Pages.
3. Set source to `Deploy from a branch`.
4. Choose branch `main` and folder `/docs`.
5. Save, then wait for the Pages URL to appear.

## Updating Wages
1. Edit `docs/data/wages.json`.
2. Keep rates in numeric format (no dollar sign).
3. Commit and push.
4. GitHub Pages will update automatically.

## Inside Classifications Data
1. Edit `docs/data/inside-wages.json`.
2. Add one object per classification under `classifications` using this shape:

```json
{
	"id": "inside-example",
	"name": "Inside Classification Name",
	"currentRate": 0,
	"rate20260601": 0,
	"benefits": [
		"Pension",
		"Health and Welfare"
	],
	"benefitNotes": "Optional recruiter note"
}
```

3. Focus only on the `6/2/2025` current rate and `6/1/2026` rate columns.
