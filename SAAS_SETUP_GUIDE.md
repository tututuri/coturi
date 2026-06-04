# SaaS Application Setup Guide

Welcome to your new SaaS platform! This guide will walk you through deploying your code to a hosting provider and quickly connecting it to your own Firebase backend using the built-in Fast Track Auto-Connect wizard.

---

## Part 1: Deploying the Application

You can host this application easily on platforms like Vercel or Netlify.

### Option A: Deploy on Vercel (Recommended)
1. **Prepare your Code:** Ensure your application code is in a GitHub repository.
2. **Import Project:** Go to your Vercel Dashboard (vercel.com) and click **"Add New" -> "Project"**.
3. **Connect GitHub:** Locate your repository and click "Import".
4. **Deploy:** Leave the Framework Preset as **Vite**. Skip adding Environment Variables for now and click **"Deploy"**.
5. *Wait for the deployment to finish. When you visit the deployed site, you will see the Setup Wizard prompting for a Firebase connection.*

### Option B: Deploy on Netlify
1. **Import Project:** Go to your Netlify Dashboard (netlify.com) and click **"Add new site" -> "Import an existing project"**.
2. **Connect GitHub:** Select your repository.
3. **Deploy:** Netlify will automatically detect Vite settings (`npm run build`, publish directory: `dist`). Click **"Deploy site"**.
4. *Once live, visit the URL to see the Setup Wizard.*

---

## Part 2: Firebase Configuration & Auto-Connect

### 1. Create a Firebase Project
* Go to the [Firebase Console](https://console.firebase.google.com/).
* Click **"Add project"** and follow the wizard. (You can disable Google Analytics for testing purposes).

### 2. Enable Firestore & Authentication
* **Authentication:** On the left menu, click **Build > Authentication**. Click **"Get Started"** and enable the **Email/Password** provider.
* **Database:** Click **Build > Firestore Database**. Click **"Create database"**, select **Start in test mode**, and choose a location close to your users.

### 3. Get Your Config
* Go to **Project Settings** (the gear icon next to "Project Overview").
* Under "Your apps", click the **Web icon (`</>`)** to register your app.
* Enter a nickname and click "Register app".
* You will be presented with a `firebaseConfig` object in a code block. **Copy this entire code block.**

### 4. Use Fast Track Auto-Connect (Browser Setup)
* Open your deployed application URL (from Vercel or Netlify). You will see the **Setup Wizard**.
* Locate the **"🚀 Fast Track: Auto-Connect"** section.
* **Paste** the `firebaseConfig` object you copied from Firebase into the text area.
* Click **"Connect Instantly"**. 
* *Your website will automatically connect to your Firebase project and reload! You can now test it live.*

---

## Part 3: Finalizing Production Deployment

*The Fast Track connection is saved in your browser for testing. To make the site functional for all your users, you need to add your Firebase keys as environment variables.*

1. Locate the **Environment Variables** section in your hosting provider:
    * **Vercel:** Project Settings -> Environment Variables.
    * **Netlify:** Site configuration -> Environment variables.
2. Add the following keys (mapping them to the values in your `firebaseConfig`):
    * `VITE_FIREBASE_API_KEY` (map to `apiKey`)
    * `VITE_FIREBASE_AUTH_DOMAIN` (map to `authDomain`)
    * `VITE_FIREBASE_PROJECT_ID` (map to `projectId`)
    * `VITE_FIREBASE_STORAGE_BUCKET` (map to `storageBucket`)
    * `VITE_FIREBASE_MESSAGING_SENDER_ID` (map to `messagingSenderId`)
    * `VITE_FIREBASE_APP_ID` (map to `appId`)
3. **Redeploy** your application in Vercel/Netlify. The Setup Wizard will disappear for everyone, and your store is fully live!

---

## Part 4: Grant Yourself Admin Access

Now that your site is live, you need Admin permissions to access the dashboard to add products, manage users, and configure settings.

1. Go to your live website and **Sign Up** for a new account.
2. Go back to your [Firebase Console](https://console.firebase.google.com/) and navigate to **Firestore Database**.
3. Open the `users` collection. Find the document that corresponds to your newly created account.
4. Add or edit the `role` field. Change its value from `"user"` to `"admin"`.
5. Refresh your website. You will now have the **Admin Dashboard** option available in your profile menu!
