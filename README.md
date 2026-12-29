# FMCSA Hours of Service calculator (property-carrying)

[![test](https://github.com/blureshot/fmcsa-hos-compliance-calc/actions/workflows/test.yml/badge.svg)](https://github.com/blureshot/fmcsa-hos-compliance-calc/actions/workflows/test.yml)
[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/blureshot/fmcsa-hos-compliance-calc)

**Open the page:** https://blureshot.github.io/fmcsa-hos-compliance-calc/

Dependency-free calculator for the US FMCSA Hours of Service rules for property-carrying CMV drivers (49 CFR 395.3). Answers "how much can I still drive today" and "when is the next mandatory stop". Browser page plus a Node CLI (`hos-calc`), MIT licensed.

## Rules applied

| Rule | Limit |
|---|---|
| Driving limit | 11 hours of driving after 10 consecutive hours off duty |
| 14-hour window | No driving after the 14th hour since coming on duty following 10 hours off |
| 30-minute break | Required after 8 cumulative hours of driving without a 30-minute interruption |
| 60/70-hour limit | No driving after 60 hours on duty in 7 consecutive days or 70 hours in 8 days |
| 34-hour restart | 34 or more consecutive hours off duty restart the 7 or 8-day period |
| Adverse driving conditions | 11-hour and 14-hour limits extended by up to 2 hours |

Not covered: sleeper berth split periods, the 150 air-mile short-haul exception and passenger-carrying rules. The calculator is a planning aid; the ELD record is what an inspector looks at.

## Command line

Node.js 18 or newer, nothing to install. Times are decimal hours (8.5 = 8h 30m).

```
git clone https://github.com/blureshot/fmcsa-hos-compliance-calc
cd fmcsa-hos-compliance-calc

$ node bin/hos-calc.js --drive 6 --window 8.5 --since-break 6 --days 8,9,7,10,8,9,7
Driving left (11h): 5h 00m
Window left (14h): 5h 30m
30-minute break due in: 2h 00m
70/8 used: 66h 30m, left: 3h 30m, back tomorrow: 8h 00m
Can still drive today: 3h 30m (limited by cycle)
Next mandatory stop in: 2h 00m (break)
```

| Option | Meaning |
|---|---|
| `--drive` | hours driven since the last 10 hours off duty |
| `--window` | hours since coming on duty after the last 10 hours off |
| `--since-break` | hours driven since the last 30-minute interruption (default `--drive`) |
| `--today` | on-duty hours today, driving + on duty not driving (default `--window`) |
| `--cycle` | `70/8` (default) or `60/7` |
| `--days` | on-duty hours of the previous days, oldest first (7 for 70/8, 6 for 60/7) |
| `--off` | current consecutive off-duty hours (34 or more = restart) |
| `--adverse` | adverse driving conditions exception |
| `--json` | JSON output |

Exit codes: 0 ok, 1 invalid input, 3 the entered hours already break a rule.

## Homebrew

```sh
brew install blureshot/tap/fmcsa-hos-compliance-calc
hos-calc --help
```

## Docker

Public image (`node:20-alpine`, runs as a non-root user):

```sh
docker run --rm ghcr.io/blureshot/fmcsa-hos-compliance-calc --drive 6 --window 8.5 --since-break 6 --days 8,9,7,10,8,9,7
docker run --rm ghcr.io/blureshot/fmcsa-hos-compliance-calc --drive 2 --window 3 --off 36
```

## Library

```js
const h = require('./src/hos.js');
const s = h.status({ driving: 6, window: 8.5, sinceBreak: 6, history: [8, 9, 7, 10, 8, 9, 7] });
s.canDriveToday;   // 3.5
h.nextStop(s);     // { hours: 2, reason: 'break' }
```

## Tests

```
node --test test/*.test.js
```

## Related

To check a carrier's public FMCSA registration, authority and safety record by USDOT or MC number, see [USDOTRadar](https://usdotradar.com/?utm_source=github&utm_medium=readme&utm_campaign=fmcsa-hos-compliance-calc).

## License

MIT
