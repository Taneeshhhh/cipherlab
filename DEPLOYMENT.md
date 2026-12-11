# Deploy CipherLab to Vercel

CipherLab deploys as static HTML, CSS, JavaScript, fonts, and images. It needs the standard Vercel HTTPS hostname and the files in `dist/`. For a personal, non-commercial portfolio, use Vercel Hobby within its limits. Leave the paid integrations, storage, and domain purchase steps unused. [Vercel Hobby terms and limits](https://vercel.com/docs/plans/hobby)

## 1. Create the GitHub repository

After approval, sign in to GitHub and create an empty repository. Choose the owner, repository name, and approved visibility. Leave the README, licence, and `.gitignore` initialization options unchecked because the local release already contains those files. [GitHub import guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

Run these commands from the local repository on `main`, replacing `OWNER` and `REPOSITORY` with the actual values.

```powershell
git status --short
git log -1 --oneline
git remote add origin https://github.com/OWNER/REPOSITORY.git
git remote -v
git push -u origin main
```

## 2. Import and deploy on Vercel

1. Sign in to Vercel. From the intended Hobby scope, open **Add New → Project**. Connect GitHub when prompted and grant the Vercel integration access to the CipherLab repository. [Vercel GitHub integration](https://vercel.com/docs/git/vercel-for-github)
2. Import the repository and keep the root directory at the repository root. Confirm the Vite preset and the checked-in [project configuration](vercel.json). [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

   | Setting | Value |
   | --- | --- |
   | Framework preset | Vite |
   | Root directory | Repository root |
   | Install command | `npm ci` |
   | Build command | `npm run build:deploy` |
   | Output directory | `dist` |
   | Node.js | 24.x, pinned in `package.json` |
   | Environment variables | Leave empty |
   | Production branch | `main` |

3. Select **Deploy**. After the build succeeds, copy the **production** `https://…vercel.app` URL and check the deployment lists the intended commit. Vercel uses `main` for production when it is the default production branch. [Vercel Git deployment](https://vercel.com/docs/git) · [Supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)

## 3. Verify the production URL

Open the home page, `/#/experiments`, `/#/rsa`, and `/#/hashing` directly, then refresh each lab. Route identifiers follow `#`, so the HTTP request is for `/` and the browser selects the lab. Use `/#/rsa` as the lab URL. This routing works on a static host without a path rewrite.

In Playwright, confirm the production origin is a secure context, hash `abc` and compare it with the SHA-256 test vector, load the RSA worked example, and open another lazy lab such as AES. Check same-origin JavaScript, CSS, fonts, and the bundled image, plus `/LICENSE` and `/third-party-notices.txt`. Exercise navigation at a narrow viewport and capture any failed requests or console errors. [Web Crypto secure-context requirement](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API)

The FHE lesson is a conceptual circuit simulation. A WebAssembly runtime is only part of the [future FHE research plan](PLAN.md). Current production compatibility does not depend on Wasm support or cross-origin isolation headers.
