import React, { useState } from 'react';

export default function SetupWizard() {
  const [copied, setCopied] = useState<string | null>(null);
  const [fastConfig, setFastConfig] = useState('');
  const [error, setError] = useState('');

  const handleAutoConnect = () => {
    try {
      // Very basic extraction of keys from the pasted code block
      const extractValue = (key: string) => {
        const regex = new RegExp(`${key}\\s*:\\s*(['"\`])(.*?)\\1`);
        const match = fastConfig.match(regex);
        return match ? match[2] : null;
      };

      const extracted = {
        apiKey: extractValue('apiKey'),
        authDomain: extractValue('authDomain'),
        projectId: extractValue('projectId'),
        storageBucket: extractValue('storageBucket'),
        messagingSenderId: extractValue('messagingSenderId'),
        appId: extractValue('appId'),
      };

      if (!extracted.apiKey || !extracted.projectId) {
        setError('Could not extract apiKey or projectId. Please ensure you pasted the entire firebaseConfig object.');
        return;
      }

      localStorage.setItem('saas_firebase_config', JSON.stringify(extracted));
      window.location.reload();
    } catch (err) {
      setError('An error occurred while parsing the configuration.');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            SaaS Template Setup
          </h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
            It looks like this application is running without a connected Firebase account. 
            Follow the steps below to configure your own database and launch your store.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-6 md:p-8 space-y-8">
            
            {/* Fast Track */}
            <section className="bg-blue-50 dark:bg-blue-900/10 -mx-6 md:-mx-8 px-6 md:px-8 py-6 border-y border-blue-100 dark:border-blue-900/30">
              <h2 className="text-xl font-bold flex items-center gap-3 text-blue-800 dark:text-blue-300">
                🚀 Fast Track: Auto-Connect
              </h2>
              <div className="mt-4 ml-11 space-y-4 text-slate-600 dark:text-slate-400">
                <p>Don't want to mess with environment variables right now? Paste your entire <code>firebaseConfig</code> object below to connect instantly in your browser.</p>
                <textarea 
                  value={fastConfig}
                  onChange={(e) => setFastConfig(e.target.value)}
                  placeholder="const firebaseConfig = { ... };"
                  className="w-full h-32 p-4 font-mono text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
                <button 
                  onClick={handleAutoConnect}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2.5 rounded-xl transition-colors shadow-sm"
                >
                  Connect Instantly
                </button>
                <p className="text-xs text-slate-500 mt-2">
                  Note: This saves the config to your browser's local storage for testing. For a production deployment, you still need to set the environment variables in Vercel/Netlify as shown in Step 4.
                </p>
              </div>
            </section>

            {/* Step 1 */}
            <section>
              <h2 className="text-xl font-bold flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm">1</span>
                Create a Firebase Project
              </h2>
              <div className="mt-4 ml-11 text-slate-600 dark:text-slate-400">
                Go to the <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Firebase Console</a>, click "Add Project", and follow the wizard. 
                Disable Google Analytics for now if you just want to test.
              </div>
            </section>

            {/* Step 2 */}
            <section>
              <h2 className="text-xl font-bold flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm">2</span>
                Enable Firestore & Authentication
              </h2>
              <div className="mt-4 ml-11 space-y-3 text-slate-600 dark:text-slate-400">
                <p>1. In the left sidebar, click <strong>Authentication</strong> &gt; <strong>Get Started</strong>. Enable the <strong>Email/Password</strong> sign-in method.</p>
                <p>2. Then, click <strong>Firestore Database</strong> &gt; <strong>Create Database</strong>. Choose <strong>Start in test mode</strong>.</p>
                <p>3. If prompted for a location, select one close to your users.</p>
              </div>
            </section>

            {/* Step 3 */}
            <section>
              <h2 className="text-xl font-bold flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm">3</span>
                Register your Web App
              </h2>
              <div className="mt-4 ml-11 space-y-3 text-slate-600 dark:text-slate-400">
                <p>Go to your Project Settings (the gear icon next to Project Overview), scroll down to "Your apps", and click the Web icon (&lt;/&gt;). </p>
                <p>Register the app and you will be provided with a <code>firebaseConfig</code> object containing your keys.</p>
              </div>
            </section>

            {/* Step 4 */}
            <section>
              <h2 className="text-xl font-bold flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm">4</span>
                Add Environment Variables
              </h2>
              <div className="mt-4 ml-11 space-y-4 text-slate-600 dark:text-slate-400">
                <p>If you are hosting this on Vercel, Netlify, or running locally, add the following environment variables mapping to the keys from your Firebase config.</p>
                
                <div className="bg-slate-100 dark:bg-slate-900 rounded-xl p-4 font-mono text-sm border border-slate-200 dark:border-slate-700">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">.env file / Vercel Panel</span>
                  </div>
                  {`VITE_FIREBASE_API_KEY=\nVITE_FIREBASE_AUTH_DOMAIN=\nVITE_FIREBASE_PROJECT_ID=\nVITE_FIREBASE_STORAGE_BUCKET=\nVITE_FIREBASE_MESSAGING_SENDER_ID=\nVITE_FIREBASE_APP_ID=`}
                </div>
                
                <div className="mt-4 p-4 border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-sm leading-relaxed text-blue-800 dark:text-blue-200">
                  <p className="font-semibold mb-2">How to map your values:</p>
                  <ul className="list-disc ml-5 space-y-1">
                    <li><code className="bg-blue-100 dark:bg-blue-800/50 px-1 py-0.5 rounded">VITE_FIREBASE_API_KEY</code> = copy the value of <strong>apiKey</strong></li>
                    <li><code className="bg-blue-100 dark:bg-blue-800/50 px-1 py-0.5 rounded">VITE_FIREBASE_AUTH_DOMAIN</code> = copy the value of <strong>authDomain</strong></li>
                    <li><code className="bg-blue-100 dark:bg-blue-800/50 px-1 py-0.5 rounded">VITE_FIREBASE_PROJECT_ID</code> = copy the value of <strong>projectId</strong></li>
                    <li><code className="bg-blue-100 dark:bg-blue-800/50 px-1 py-0.5 rounded">VITE_FIREBASE_STORAGE_BUCKET</code> = copy the value of <strong>storageBucket</strong></li>
                    <li><code className="bg-blue-100 dark:bg-blue-800/50 px-1 py-0.5 rounded">VITE_FIREBASE_MESSAGING_SENDER_ID</code> = copy the value of <strong>messagingSenderId</strong></li>
                    <li><code className="bg-blue-100 dark:bg-blue-800/50 px-1 py-0.5 rounded">VITE_FIREBASE_APP_ID</code> = copy the value of <strong>appId</strong></li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Step 5 */}
            <section>
              <h2 className="text-xl font-bold flex items-center gap-3">
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-sm">5</span>
                Grant Yourself Admin Access
              </h2>
              <div className="mt-4 ml-11 space-y-3 text-slate-600 dark:text-slate-400">
                <p>Once you redeploy your app with these environment variables, the setup screen will vanish!</p>
                <p className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700/50 p-4 rounded-xl text-yellow-800 dark:text-yellow-200">
                  <strong>Important:</strong> After you sign up on your live site, go back to your Firebase Console &gt; Firestore Database. You will see a <code>users</code> collection. Find your document (it matches your user ID) and manually change the <code>role</code> field from <code>"user"</code> to <code>"admin"</code>. 
                  Refresh your site, and you will now have access to the Admin Dashboard!
                </p>
              </div>
            </section>

          </div>
        </div>
      </div>
    </div>
  );
}
