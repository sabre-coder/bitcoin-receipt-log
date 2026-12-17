# Sats Progress · Bitcoin goal cards and README badges

Make a small, static progress image without publishing a Bitcoin address or
a transaction list. A current balance can drop when coins are spent. The
card counts incoming entries in a chosen period. It stays the same until
you generate a replacement.

**[Try the free editor](https://sabre-coder.github.io/sats-progress/)** ·
[Offline HTML download](https://github.com/sabre-coder/bitcoin-receipt-log/releases/download/progress-v1.0.0/Sats-Progress.html)
· [SHA-256](SHA256SUMS) · [Example log](example.md)

![Example with 23,070 sats logged toward a 30,000 sat goal in January and February 2026](sats-progress.svg)

## Try it in a minute

1. Open the editor. Five of the six fictional entries fall within January
   and February. Extend **Through** to 1 March 2026. The total changes from
   23,070 to 24,570 sats. The fictional target is 30,000 sats.
2. Choose **Enter total** to use your own numbers. Set a total, a goal and
   an end date. In manual mode the dates are labels. You decide the amount.
3. Save the full card as SVG or PNG, or choose **Badge** for a small
   percentage bar. The card is 1200 × 630 pixels. The badge is 450 × 64.
4. For a README, keep the exported image beside the Markdown file and
   choose **Copy Markdown**. Check the relative path and filename. You
   publish the file yourself. There is no automatic posting or remote image.

![Example progress badge with a percentage of 76.9](sats-badge.svg)

## Work from a log

Download and verify `Sats-Progress.html`. Open the saved file in a recent
desktop browser. With **Open log**, select the original `RECEIPTS.md`
created by [Bitcoin Receipt Log](../README.md). Enter the goal and dates.
Only the local file offers import. The [web demo](https://sabre-coder.github.io/sats-progress/)
has no file picker. Keep wallet files, keys and recovery phrases away from
both versions.

- Use 1 to 16 digits for a whole satoshi amount. A goal must be positive.
  A manual total may be zero. An empty marked block produces a zero total.
- Both days are included in UTC, using the block times in the log. An
  empty start date includes every earlier entry. The input limit is
  2 MiB and 5,000 entries in one marked block of UTF-8 Markdown.
- The editor checks dates, transaction links and markers, repeated IDs
  and matching BTC and satoshi amounts before filtering dates. A malformed
  row anywhere in the block stops the export. It never fetches a transaction.
- Percentages round down to one decimal place and stop at 100%. A positive
  fraction under 0.1% is marked as such. The full card retains the actual
  amount when you pass the goal.

### What can readers learn?

The regular card includes both amounts and the selected dates. **Show
percentage only** omits both amounts and retains the date range. The
badge also omits dates. The Markdown descriptions follow those choices.
Someone who already knows your target may infer the approximate amount
from a percentage. Review each export before sharing.

Receipts can include change and self-transfers. The log might be missing
payments or include transactions later removed from the chain. The editor
does no chain verification or attribution. The graphic cannot establish
donor counts, current balance, profit or whether anyone paid for a product.

## Terminal

In this folder, Node.js 22 or later can make an SVG without dependencies.
Review the source first. These commands read the fictional log and write
new files. Choose unused paths so you do not overwrite earlier work.

```sh
node export.mjs --goal 30000 --from 2026-01-01 --through 2026-02-28 < example.md > my-card.svg
node export.mjs --goal 30000 --through 2026-02-28 --badge < example.md > my-badge.svg
```

Use `--day` for a light background and `--percent-only` for the card
without amounts. Pass `--through` explicitly for reproducibility. Bad
input produces an error on standard error and exit code 2. Check the exit
code before using the output.

```sh
node --test progress.test.mjs
node build.mjs --check
```

Run `node build.mjs` after editing the sources. It also produces the web
edition and the two sample SVGs. No third-party library or network access
is required. This [MIT](../LICENSE) tool was built with AI assistance.
Contributions to [open-source development](../README.md#support) are
optional. All features are free.
