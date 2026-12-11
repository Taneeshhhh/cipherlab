# CipherLab

CipherLab is a browser-based atlas of cryptography and digital trust. Start with the beginner path or open the experiment index to explore a specific algorithm.

## Open locally

Run these commands from the repository root in PowerShell. Use the URL Vite prints. The development server normally opens at [http://localhost:5173](http://localhost:5173).

```powershell
npm.cmd ci
npm.cmd run dev
```

To audit the production build locally, run the following and open [http://127.0.0.1:4173](http://127.0.0.1:4173).

```powershell
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173
```

## Verification

```powershell
npm.cmd run typecheck
npm.cmd run test:unit -- --pool=threads
npm.cmd run test:e2e
```

Use the same browser suite against the built files for release verification. The suite starts and stops its own preview server.

```powershell
npm.cmd run build
$env:CIPHERLAB_TEST_PRODUCTION = '1'
npm.cmd run test:e2e
Remove-Item Env:CIPHERLAB_TEST_PRODUCTION
```

The browser suite targets Microsoft Edge through Playwright. Use the theme button in the header to audit both palettes. On a first visit, the theme follows the system preference.

## Architecture and deployment

- `src/app/` contains the routes and experiment registry. Labs load by route.
- `src/features/` contains the editorial interfaces. `src/crypto/` and `src/protocols/` contain math, Web Crypto adapters, and local simulation models.
- Deploy the content of `dist/` to a static HTTPS host. The fragment routes work with standard static hosting. Serve the bundled assets and fonts from the same origin.
- Small teaching keys and symbolic protocol simulations illustrate specific concepts. Browser Web Crypto exercises require HTTPS or a trustworthy local origin. The FHE circuit lesson evaluates a plaintext reference and labels its simulated steps.

[Implementation and verification](PLAN.md) · [Design system](DESIGN.md)
