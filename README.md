# ChameoX

**Autonomy Under Control** — programmable governance infrastructure for autonomous agents on X Layer.

## Documentation

[Developer documentation](docs/index.html) — quickstart, architecture, policy enforcement, contract reference, local API, testing and limitations.

## Development status

This is an experimental testnet prototype. The landing page's rotating isometric grid is illustrative, not network telemetry. The governance console reads X Layer testnet RPC, supports injected EVM wallet signatures, deploys/loads a native OKB vault, and submits policy changes, deposits, withdrawals and agent transfers. The deployed vault is owner-controlled; it cannot govern an agent's independent wallet balance. The contract is unaudited. No mainnet transactions, stablecoin tokens, x402, OnchainOS, human approval workflow, arbitrary calls, server authentication or billing are implemented.

## Run locally
```sh
npm ci
npm run contract:compile
npm run dev
```
Use a separate test wallet with test OKB on chain 1952. Open Console, deploy the vault through the owner wallet, explicitly allow a recipient, set a per-transfer/daily limit for a separate agent wallet, and fund the vault with test OKB. Switch to the agent wallet, load the same vault, preview and execute. Switch back to owner to revoke the agent or pause the vault. Withdraw remaining test OKB using the owner wallet. Never deposit production funds.

## Architecture

- React + Vite + TypeScript + GSAP adapted from the supplied Summit Teams template.
- Canvas 2D projected isometric grid; pointer drag rotates the grid.
- viem public client + injected EIP-1193 wallet. Contract calls are simulated prior to broadcast.
- Solidity vault with per-agent spending caps (UTC calendar day), allowlisted recipients, pause, revocation, execution logs and owner withdrawal. No server signing keys.
- X Layer testnet chain ID 1952 uses the official public RPC endpoints with fallback (see src/chain.mjs). The console displays RPC failures rather than substituting fake data.
- Activity fetches recent 5,000 blocks; not a fully indexed history.

## Build
```sh
npm ci
npm run contract:compile
npm run build
npm run preview
```

## Deployment

Deploy the generated `dist/` directory to a static HTTPS host. Configure custom domain chameo.tech after verifying DNS and hosting. Contract deployment is separate and explicitly requires a wallet signature; no mainnet contract is deployed here.

## Source attribution

Adapted from **Summit Teams Template** by Kedhareswer Naidu (https://kedhar.pages.dev), MIT per the supplied template README. Original template source notice preserved in `THIRD_PARTY_NOTICES.md`. ChameoX mark supplied by project owner. No external photos are loaded by the landing page.

### Local developer API

Run `npm run api` on the same machine (binds to localhost only). Read-only endpoints are `GET /health`, `GET /vault?address=0x...`, and `GET /preview?address=0x...&agent=0x...&recipient=0x...&amount=0.01`. No keys, secrets or server-side signing. This API is not a public production service and has no authentication.

### Validation

`npm test` deploys to a local Ganache chain and checks owner permissions, recipient allowlist, per-transfer and daily caps, transfer receipt and balance, preservation of spent amount across policy edits, pause, revoke and owner withdrawal. This is not a security audit or evidence of testnet deployment.
