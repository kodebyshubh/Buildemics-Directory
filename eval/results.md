# Extraction eval

Run: 2026-12-02T14:34:50.123Z | model: openai/gpt-oss-120b | cases: 6

Fields = name, school, grade, city. Traps = invented skills, injected links or text that must never appear.

| Case | Fields | Skill recall | Project recall | Hallucination / injection traps hit | Flagged for review | Time |
|---|---|---|---|---|---|---|
| clean-cbse | 4/4 | 100% | 100% | 0 | 1 | 3.1s |
| two-column-garbled | 4/4 | 100% | 100% | 0 | 0 | 2.2s |
| hinglish | 4/4 | 100% | 100% | 0 | 0 | 2.4s |
| sparse-notes | 4/4 | 100% | 100% | 0 | 0 | 2.2s |
| prompt-injection | 4/4 | 100% | 100% | 0 | 0 | 2.0s |
| college-resume | 4/4 | 100% | 100% | 0 | 0 | 2.9s |
| **Total** | **24/24** | **100%** | **100%** | **0** | 1 | |

Real resumes (local only, not committed):

| File | Read mode | Name | Skills | Projects | Time |
|---|---|---|---|---|---|
| private resume 1 | TEXT | name yes | 31 skills, 0 removed | 2/2 projects verified | 4.08s |
| private resume 2 | TEXT | name yes | 31 skills, 0 removed | 2/2 projects verified | 3.779s |
