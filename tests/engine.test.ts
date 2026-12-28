import test from "node:test";
import assert from "node:assert/strict";
import { initialScenario } from "../src/types.js";
import { scenarioSchema, simulate, demoTurn } from "../server/engine.js";
test("validates scenario bounds and duplicates", () => {
  assert.equal(scenarioSchema.safeParse(initialScenario).success, true);
  assert.equal(
    scenarioSchema.safeParse({ ...initialScenario, rounds: 12 }).success,
    false,
  );
  assert.equal(
    scenarioSchema.safeParse({
      ...initialScenario,
      agents: [initialScenario.agents[0], initialScenario.agents[0]],
    }).success,
    false,
  );
});
test("demo executes every round and agent, preserves order and produces bounded analysis", async () => {
  const events: unknown[] = [];
  const run = await simulate(
    initialScenario,
    (t) => events.push(t),
    new AbortController().signal,
  );
  assert.equal(events.length, 12);
  assert.equal(run.turns[0].agentId, "founder");
  assert.equal(run.turns.at(-1)?.round, 3);
  assert.ok(run.outcome.support >= 0 && run.outcome.support <= 100);
  assert.match(run.outcome.summary, /Rule-based/);
});
test("changed variables influence demo signals", () => {
  const low = demoTurn(
    {
      ...initialScenario,
      variables: { budget: 10, competition: 90, demand: 10 },
    },
    initialScenario.agents[0],
    1,
    [],
  );
  const high = demoTurn(
    {
      ...initialScenario,
      variables: { budget: 90, competition: 10, demand: 90 },
    },
    initialScenario.agents[0],
    1,
    [],
  );
  assert.ok(high.support > low.support);
  assert.ok(high.risk < low.risk);
});
test("cancellation prevents subsequent calls", async () => {
  const c = new AbortController();
  let count = 0;
  await assert.rejects(
    simulate(
      initialScenario,
      () => {
        count++;
        c.abort();
      },
      c.signal,
    ),
  );
  assert.equal(count, 1);
});
