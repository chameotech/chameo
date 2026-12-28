import { writeFileSync } from "node:fs";
writeFileSync(
  "index.html",
  '<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><meta name="theme-color" content="#07190f"/><link rel="icon" href="/logo.png"/><title>Chameo \u2014 Scenario Simulation</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n',
);
