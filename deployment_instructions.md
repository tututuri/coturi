# Step-by-Step Instructions: AI Studio to Vercel

Here is exactly how you can recreate this setup and deploy it to a live production environment.

## Phase 1: Recreating in AI Studio
1. Navigate to [Google AI Studio Build](https://aistudio.google.com/build).
2. Create a new "Blank App".
3. Inside the chat, copy and paste the contents of `master_prompt.txt` directly to the AI agent.
4. Let the AI generate the files. Wait for it to prompt you to connect **Firebase**.
5. Once prompted, set up Firebase (click accept on the screen it shows) so your real database and authentication system are bootstrapped.
6. If the layout feels slightly different, upload or drop the `wireframe.md` text into the chat and say: *"Format the pages exactly according to this wireframe structure".*

## Phase 2: Exporting to GitHub
1. In your completed AI Studio project, click on the **Cloud / Deploy icon** (or the **Settings/Menu icon** depending on the UI) in the top right.
2. Select **Export to GitHub**. 
3. Connect your GitHub account if you haven't already.
4. Choose a repository name (e.g., `smm-panel-app`) and finish exporting.
5. Alternatively, if export to GitHub isn't available, click **Export to ZIP**, extract it on your computer, create a new Github repo, and push the code manually using git.

## Phase 3: Deploying to Vercel
1. Go to [Vercel.com](https://vercel.com/) and create a free account or log in.
2. Click **Add New... -> Project**.
3. Import the GitHub repository you just created.
4. Framework Preset: Vercel should automatically detect **Vite**. If not, select Vite.
5. In the **Environment Variables** section on Vercel, you need to add your Firebase configuration. You can find this inside your repo in `.env` or `firebase-applet-config.json` inside AI Studio. 
   - *Note: Since we hardcoded the config via the json file in AI Studio natively, it might just work immediately without ENV variables, but it's best practice to secure them later.*
6. Click **Deploy**.
7. Wait 1-2 minutes for Vercel to build the Vite project.
8. Click **Visit**. Congratulations, your app is now live!
9. Set up your custom domain inside Vercel's Domain settings if desired.
