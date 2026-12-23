# Maestro CTR Reconcile

Your ad report shows 784 clicks in total. For individual campaigns you only have impressions and rounded click-through rates. Can those numbers agree?

[Try the browser tool](https://timkeeeeeen.github.io/maestro-ctr-reconcile/) or use the JavaScript module locally. There are no dependencies. The browser tool processes pasted data locally and exports a CSV with the original number of decimal places in a separate column.

| Impressions | Displayed CTR | Possible clicks | With 784 total |
| ---: | ---: | ---: | ---: |
| 80,000 | 0.73% | 580–587 | 584–585 |
| 20,000 | 1.00% | 199–200 | 199–200 |

Multiplying the displayed rates by the impression counts gives 784. There are two ways to get there. The first row could have 584 clicks and the second 200, or they could have 585 and 199. A reported total of 788 would require a different explanation.

## Local use

Run the example in a Node.js ES module beside engine.mjs. Use Node.js 20 or later. Run the test suite with `node --test engine.test.mjs`. For the browser version serve this directory with `python3 -m http.server 8000 --bind 127.0.0.1` and visit http://127.0.0.1:8000/.

~~~js
import {reconcile} from './engine.mjs'
const result = reconcile('80000 0.73%\n20000 1.00%', '784', 'nearest')
console.log(result.status, result.rows[0].conditional)
// fits { low: 584n, high: 585n }
~~~

Counts are decimal strings on input and BigInt on output. Pass an empty total for the full range. Each line accepts impressions followed by a percentage, separated by whitespace or a comma. Use a decimal point, no thousands separators, and preserve trailing zeros. Limits are 1,000 rows, 24 digits per count and six decimal places per rate.

## Method and limits

Nearest rounding with ties up treats 0.73% as the interval from 0.725% inclusive to 0.735% exclusive. Truncation uses 0.73% through just below 0.74%. Pass 'truncate' for that case. Integer arithmetic keeps ties exact. To constrain one row, subtract the other rows’ possible counts from the total and intersect the result with the row’s original range.

Use disjoint rows with the same filters, click definition and date range. This assumes zero to one click per impression and a positive denominator. Weighted events, modeled clicks, banker's rounding, and overlapping segments can violate those assumptions. A compatible total does not establish the actual counts.

If you have raw clicks, [combine them with Maestro’s CTR calculator](https://maestrogtm.com/ctr-calculator/). Share a [fictional example in Discussions](https://github.com/timkeeeeeen/maestro-ctr-reconcile/discussions) if your dashboard uses another rule.
