# Deploy OcuDose on Vercel

The repository is configured for Vercel's Python 3.13 runtime. `app.py` is the FastAPI entrypoint for both solver APIs. Static files are staged under `public/`.

## Publish the changes to GitHub

Vercel must build the deployment-ready version of this repository. Commit and push these local changes to a GitHub repository you own or can write to. If you cloned the upstream project without write access, create a fork and push your branch there.

## Import into Vercel

1. Sign in at [vercel.com](https://vercel.com/) and select **Add New → Project**.
2. Import the GitHub repository containing these changes and authorize Vercel to access it.
3. Keep the **Root Directory** at the repository root.
4. Choose **Other** for the framework preset.
5. Leave the Build Command and Install Command empty. Keep the Output Directory as `public`.
6. Deploy. Vercel reads `requirements.txt`, `.python-version`, `pyproject.toml`, and `vercel.json` from the repository root.

## Verify the deployment

- Open the deployed root URL. It rewrites to `/OcuDose/`.
- Confirm `/OcuDose/` loads the site and its 3D assets.
- Try the PDE solver and the ML solver in the interface. Their endpoints are `/api/solve` and `/api/ml-solver`.
- Check the deployment's Function Logs if an API request fails.

The PDE function returns a reduced set of field frames for Vercel while the local development server keeps its full-detail output. The ML model is bundled with the function and is not part of the public static output. Three.js is loaded from jsDelivr, so the browser needs internet access for the 3D viewer.