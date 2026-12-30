# Reflection: multi-agent implementation of the monthly spending report

## 1. Which tasks ran in parallel, and which were sequential? Was the grouping expected?

| Order | Work | Run by |
|---|---|---|
| 1 | Step 1 (types), then Step 2 (calculation helper) | Main session, sequentially |
| 2 | Steps 3 and 4 (both endpoints), in that order | Subagent A |
| 2 | Step 5 (frontend view) | Subagent B, in parallel |
| 2 | Step 6 (unit tests) | Subagent C, in parallel |
| 3 | Step 7 (verification) | Main session, after all three |

The grouping mostly followed the plan's three phases, with two differences:

- The plan puts Steps 3 to 6 together in one phase, but not all four could run independently. Steps 3 and 4 share a file, so they went to one agent.
- Steps 1 and 2 were not delegated. Everything depended on them, and they were too small to be worth a handoff.

Steps 5 and 6 could run alongside the endpoints because the plan already fixed the types and the URL contract.

## 2. How were Steps 3 and 4 handled, given the shared file? Was intervention needed?

One agent did both, Step 3 first and then Step 4. The overlap was identified before any agent started, so I did not have to intervene. The resulting `reports.ts` is consistent: both endpoints use the same month validation and error message, and both call `calculateMonthlyReport`. No worktrees were needed.

## 3. What did the code review agent catch that would otherwise have been missed?

By the time of the review, typechecks passed, 46 tests passed and the report view had been checked in the browser.

The most useful findings:

- **Rounding changed the result, not only the display.** Two agents had mentioned unrounded floating-point sums, as an oddity in the JSON and CSV values. The review showed that a category exactly on its limit (0.30, with expenses of 0.10 and 0.20) was marked "Over budget" on screen.
- **Two definitions of "this month".** The report used local time and the Budget table used UTC, so they could disagree around a month boundary.
- **Missing tests.** Neither report endpoint had a test, and the new view had no end-to-end test.
- **Weak input validation in existing code** that the report depends on: expense dates and very large monthly limits.

It also reported the stale report view and the CSV formula risk, but the implementation agents had already raised both. The review's value there was rating the stale view as major.

The two major findings (stale view and rounding) were fixed, and tests were added for rounding and both endpoints, giving 64 passing tests. The minor findings are still open.

The review did not report everything. While checking the fix, we found that `deleteExpense` in `App.tsx` does not refresh the Budget table. This is a bug in existing code and is also still open.

## 4. Which Module 9 workflow steps should become pre-defined agents?

Module 9 went from a raw requirement to a clean requirement, a spec, a plan, the implementation and a PR description. Besides the code review agent built here, these are worth defining:

1. **Requirement sanitizer.** Turns a raw request into a clean one by removing names, contact details, internal codes, real client figures and credentials. The Module 9 raw requirement contained all of these. The task is narrow and repeats for every request, and a missed item is costly. A person should still check the output.
2. **Spec and plan reviewer.** A read-only agent that checks a spec or plan before implementation: gaps, untestable acceptance criteria, unclear dependencies between steps and files shared by several steps. In this exercise it could have caught that the plan's relative URLs would not reach the backend, and that it said nothing about refreshing the report or rounding.
3. **PR description writer** (lower priority). Writes the description from the diff and the test results, in a fixed format, stating what was and was not verified.

## 5. How long would this have taken without parallel subagents?

About one minute longer. The run times of the three parallel agents were:

| Agent | Time |
|---|---|
| Endpoints (Steps 3 and 4) | 36 s |
| Frontend view (Step 5) | 33 s |
| Unit tests (Step 6) | 25 s |
| **One after another** | **about 94 s** |
| **In parallel (the slowest one)** | **about 36 s** |

This is an estimate: a single session would not have needed to brief agents or have each one read the codebase again, so the real difference was probably smaller. The three agents used about 154,000 tokens between them.

For a feature this small, parallel agents saved little time and cost extra tokens. They would pay off more where the independent tasks are large. The separate review agent was worth more here than the parallelism.
