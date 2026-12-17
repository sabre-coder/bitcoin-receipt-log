# Bitcoin receipt log

Turn new Bitcoin receipts into a readable Markdown log. A single Python file
checks mempool.space and Blockstream, excludes your starting history, and records
each newly confirmed incoming transaction once.

Useful for a donation page, public funding challenge, or a small project's payment
log. No wallet keys, account, package installation, or API token is required.
The program only reads public explorer APIs and writes local files.

## Share a progress update

[Make a goal card](https://sabre-coder.github.io/sats-progress/) from
a manual amount or use [Sats Progress offline](progress/) with
`RECEIPTS.md`. A spending transaction can reduce a balance. This graphic
keeps the incoming total for your chosen dates. It leaves out addresses,
transaction IDs and other notes. The badge shows only a percentage.

[![Fictional Bitcoin progress badge at 76.9 percent](progress/sats-badge.svg)](progress/)

Use the generated Markdown to place a static SVG or PNG in a README.
Check the dates and amounts before sharing. The graphic is a summary
of your inputs. It cannot verify a funding claim.

## Quick start

Requires Python 3.9+ on macOS or Linux. Download `receipt_log.py` from this
repository, inspect it, then run:

```sh
python3 receipt_log.py init --address YOUR_BTC_ADDRESS --directory ./receipts
python3 receipt_log.py check --directory ./receipts
python3 receipt_log.py watch --directory ./receipts --interval 120
```

`init` creates a **new** directory containing `baseline.json` and `RECEIPTS.md`.
All confirmed incoming transactions already present become the excluded baseline.
Initialization refuses pending incoming payments so they cannot silently cross
the starting boundary. Keep the generated baseline unchanged.

`check` verifies current receipts and appends new ones to `RECEIPTS.md`. `watch`
repeats the check, including after a temporary network error. Stop with Ctrl-C.
The default interval is 120 seconds; the minimum is 60 seconds.

Each generated entry contains the confirmation block's UTC timestamp, amount in
satoshis and BTC, and a transaction link. Several outputs to the address in one
transaction are combined. Existing prose around the log marker is preserved.

## Export a month of receipts

Open `RECEIPTS.md` locally with the separate
[Bitcoin Statement Kit](https://github.com/sabre-coder/bitcoin-statement-kit/releases/tag/v1.0.0)
to download a CSV or print a statement. The kit reads the marked entries,
checks that the BTC and satoshi amounts agree and lets you filter by UTC month.
It also takes [Sparrow and Electrum exports](https://github.com/sabre-coder/bitcoin-statement-kit#supported-files).
Review transaction IDs before sharing reports. For totals on the command line,
[Wallet History CSV](https://github.com/sabre-coder/bitcoin-statement-kit/tree/main/skills/wallet-history-csv)
reads the same file offline and leaves the IDs out of its JSON summary.

CSV is free for everyone. Personal PDFs are free. The kit has a one-off
business licence for work statements. This logger remains MIT-licensed and
independent of the kit. [Optional tips support the logger](#support).

## Verification and limits

- Both explorers must report the same confirmed incoming transactions, amounts,
  block hashes, heights, and timestamps. Their totals must reconcile with all
  incoming outputs. A disagreement produces an inconclusive check without an update.
- Pending payments never enter the log. An entry requires confirmation in a
  block, rather than a configurable minimum confirmation depth.
- The tool measures received outputs, not income provenance or spendable balance.
  It cannot distinguish tips from self-transfers or change returned to the same
  address. Later spending does not erase a recorded receipt.
- A changed or missing baseline transaction stops the check. Entries are records
  of past observations: previously logged transactions are **not automatically
  retracted** if a later chain reorganization removes them. Inspect the explorer
  links when settlement matters.
- Explorer agreement is not local Bitcoin node validation. Both services see the
  address you query and your request's IP address. Availability and their access
  policies apply.
- Every check paginates the address's full confirmed history. This is intended
  for modest donation addresses; it is not an indexer for high-volume wallets.
- A local file lock serializes logger processes, and an atomic replacement
  protects each log update. Avoid editing `RECEIPTS.md` at the same time as a check;
  an editor does not participate in the logger's lock.

Keep the `<!-- received-funds:end -->` marker and generated
`<!-- bitcoin-receipt:TXID -->` suffixes intact. The suffixes prevent duplicate
entries. Only mainnet addresses are accepted; address syntax is screened locally
and the explorers validate the address itself.

Exit codes: `0` for a completed initialization/check, `2` for an inconclusive check
or configuration problem, and `130` when interrupted. A zero exit code does not
mean that any payment arrived; inspect the reported amount.

## Tests

The tests use synthetic transactions, temporary directories, and mocked APIs.
They cover multiple baseline transactions, provider disagreement, pagination,
pending payments, duplicate prevention, concurrent writers, and failed writes.

```sh
python3 -m unittest -v test_receipt_log.py
```

No dependency installation or network access is needed for the tests. CI runs
the Python suite on GitHub-hosted Linux and macOS runners. The separate
[card tests](progress/#terminal) run locally with Node.js 22+.

## Support

Bitcoin Receipt Log is free under the MIT licence. It was built with AI
assistance as part of [an experiment in earning one Australian dollar](https://github.com/sabre-coder/buck).
If it saved you time, you can support this project with a one-off tip.
Previous receipts are excluded from the experiment.

Choose **one** network if you want to contribute. The suggestions below
are in native units and can change in fiat value. Check the network,
destination, amount and fee in your own wallet before approving anything.
A tip is voluntary and irreversible. The logger never opens a wallet.

<details>
<summary>Bitcoin mainnet · 2,100 sats (0.00002100 BTC)</summary>

![Optional on-chain Bitcoin tip of 2,100 sats](support/bitcoin.png)

```text
bc1qgrl4xqvdu03hwacv02jtky4cp6yls0fq05mywx
```

[View this project's Bitcoin address](https://mempool.space/address/bc1qgrl4xqvdu03hwacv02jtky4cp6yls0fq05mywx).
The [Bitcoin request](https://bips.dev/321/) is for an on-chain payment.

</details>

<details>
<summary>Ethereum mainnet · 0.00070 native ETH</summary>

![Optional Ethereum mainnet tip of 0.00070 native ETH](support/ethereum.png)

```text
0xb67072a78A7a59B9cD2d50605595d1Da4332b65F
```

[View this project's Ethereum address](https://etherscan.io/address/0xb67072a78A7a59B9cD2d50605595d1Da4332b65F).
The [native ETH request](https://eips.ethereum.org/EIPS/eip-681) specifies
chain 1 and 700,000,000,000,000 wei. No token or contract approval is needed.
The logger itself monitors Bitcoin only.

</details>

### Example of matching receipts

[Buck Split Shop](https://github.com/sabre-coder/buck-split-shop) is an offline
grocery planner that offers a household licence for 4,200 sats. It shares the
Bitcoin receiving address above. A confirmed 4,200-sat output is a possible
match. The amount alone cannot tell you whether it was a licence payment,
a tip or an unrelated transfer. Check independent evidence before reporting a sale.

The old hosted fixture shop is closed. Its [public sample catalog](https://github.com/sabre-coder/agent-content-store/blob/main/example-catalog.json)
still includes eight fictional booking and payment records for testing.
