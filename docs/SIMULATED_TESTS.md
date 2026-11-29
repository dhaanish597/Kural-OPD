# Simulated OPD tests

We did not run a clinic field session (see DECISIONS 16). These are simulated visits: a person plays
the patient, in their own voice, on a real microphone. Nothing below is from a real patient or clinic.

Fill one row per run. Leave a cell blank rather than guess. Claude only summarises what is written here.

## How to run one

1. Open `/kiosk` on the laptop (and once on a phone if possible). Use a real mic, not a recording.
2. Play one of the scripts below in your own words. Do not read it word for word.
3. Open `/nurse`, then the doctor card, and check every field against what you said.
4. Write the row. Note anything confusing, slow, misheard or wrong.

## Scripts (patient roles)

| # | Role | Say roughly |
|---|---|---|
| S1 | Fever, Tamil | Name and age, fever 3 days, body pain, takes BP tablet, no allergy |
| S2 | Tanglish | "Sugar tablet morning miss pannitten", stomach pain 2 days, penicillin allergy |
| S3 | Correction | Any intake, then at the read-back correct the duration ("illa, 5 naal") |
| S4 | Red flag | "நெஞ்சு வலிக்குது", left arm pain |
| S5 | Quiet / pause | Stay silent at one question, then answer |
| S6 | English | Whole intake in English |
| S7 | Elder speaker (family member, if possible) | Any complaint in their own words |

## Runs

| Date | Who (role, not name) | Script | Device / browser | Mic | Fields wrong or missing | Red flag correct? | Time to finish | Notes |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

## Recordings for the STT check (optional)

With the speaker's consent, save each clip as `eval/audio/field/<id>.wav` and add a line to
`eval/audio/field/labels.jsonl` with what was really said, for example
`{"file": "self_01.wav", "age_group": "18-40", "ref_ta": "...", "ref_en": "..."}`. Then run
`api/.venv/bin/python scripts/eval_stt.py`. The folder is gitignored.

## Issues found

| # | Issue | Seen in run | Fixed in commit |
|---|---|---|---|
| | | | |
