import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { DollarSign, Save, CreditCard, Plus, XCircle, Edit2, Trash2 } from 'lucide-react';

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeDepositTab, setActiveDepositTab] = useState('Bank Transfer');
  const [newCrypto, setNewCrypto] = useState({ name: '', address: '' });
  
  // Custom Currency Modal State
  const [isCurrencyModalOpen, setIsCurrencyModalOpen] = useState(false);
  const [newCurrency, setNewCurrency] = useState({ country: '', name: '', code: '' });

  const defaultCurrencies = [
    { country: 'Nigeria', name: 'Nigerian Naira', code: 'NGN' },
    { country: 'United States', name: 'US Dollar', code: 'USD' },
    { country: 'United Kingdom', name: 'British Pound', code: 'GBP' },
    { country: 'European Union', name: 'Euro', code: 'EUR' },
    { country: 'Kenya', name: 'Kenyan Shilling', code: 'KES' },
    { country: 'South Africa', name: 'South African Rand', code: 'ZAR' }
  ];

  const allCurrencies = [...defaultCurrencies, ...(settings.customCurrencies || [])];
  const depositTabs = ['Bank Transfer', 'OPay', 'Crypto', 'Selar', ...(settings.customPaymentMethods || [])];

  const handleAddCustomMethod = () => {
    const name = window.prompt("Enter new custom payment method name (e.g. Cameroon - MTN MoMo, Ghana - Vodafone Cash):");
    if (name) {
      setSettings(prev => ({
        ...prev,
        customPaymentMethods: [...(prev.customPaymentMethods || []), name]
      }));
    }
  };

  useEffect(() => {
    async function load() {
      const d = await getDoc(doc(db, 'siteSettings', 'global'));
      if(d.exists()) {
        const data = d.data();
        if (!data.depositAccounts) {
          data.depositAccounts = {
            'Bank Transfer': {
              bankName: data.bankName || '',
              accountNumber: data.accountNumber || '',
              accountName: data.accountName || ''
            }
          };
        }
        setSettings(data);
      } else {
        setSettings({
          siteName: 'Turi Socials',
          siteUrl: 'https://turisocials.com',
          defaultCurrency: 'NGN',
          whatsappNumber: '+234 905 213 3836',
          whatsappMessage: 'Hello, I need help with my order.',
          primaryColor: '#1A73E8',
          depositAccounts: {
            'Bank Transfer': {
              bankName: 'GTBANK',
              accountNumber: '5775003332',
              accountName: 'Efe Madagwa'
            }
          }
        });
      }
    }
    load();
  }, []);

  useEffect(() => {
    // Quick preview functionality for color palette
    const colorPalettes: Record<string, { primary: string, primaryHover: string, darkBg: string, darkSurface: string }> = {
      'Ocean Core': { primary: '#2563EB', primaryHover: '#1D4ED8', darkBg: '#0F172A', darkSurface: '#1E293B' },
      'Cosmic Indigo': { primary: '#6366F1', primaryHover: '#4F46E5', darkBg: '#0F0F1A', darkSurface: '#1A1A2E' },
      'Arctic Sky': { primary: '#0EA5E9', primaryHover: '#0284C7', darkBg: '#020617', darkSurface: '#0C1A2E' },
      'Terminal Green': { primary: '#10B981', primaryHover: '#059669', darkBg: '#0A1628', darkSurface: '#132A1E' },
      'Solar Dark': { primary: '#F59E0B', primaryHover: '#D97706', darkBg: '#0F1117', darkSurface: '#1C1A10' },
      'Neon Rose': { primary: '#EC4899', primaryHover: '#DB2777', darkBg: '#12071C', darkSurface: '#1E0A2E' },
      'Slate Professional': { primary: '#2563EB', primaryHover: '#1D4ED8', darkBg: '#1E293B', darkSurface: '#334155' },
      'Blue x Coral': { primary: '#FF6B35', primaryHover: '#E55A2B', darkBg: '#0F172A', darkSurface: '#1E293B' },
      'Zinc Minimal': { primary: '#2563EB', primaryHover: '#1D4ED8', darkBg: '#18181B', darkSurface: '#27272A' },
      'Nebula': { primary: '#C084FC', primaryHover: '#A855F7', darkBg: '#0F172A', darkSurface: '#1E293B' }
    };
    if (settings.colorPalette) {
      const palette = colorPalettes[settings.colorPalette] || colorPalettes['Ocean Core'];
      const root = document.documentElement;
      root.style.setProperty('--primary', palette.primary);
      root.style.setProperty('--primary-hover', palette.primaryHover);
      
      if (root.classList.contains('dark')) {
        root.style.setProperty('--background', palette.darkBg);
        root.style.setProperty('--surface', palette.darkSurface);
        root.style.setProperty('--surface-dark', palette.darkBg);
      }
    }
  }, [settings.colorPalette]);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'siteSettings', 'global'), settings, { merge: true });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  }

  const handleDepositChange = (field: string, value: string) => {
    setSettings((prev: any) => ({
      ...prev,
      depositAccounts: {
        ...prev.depositAccounts,
        [activeDepositTab]: {
          ...(prev.depositAccounts?.[activeDepositTab] || {}),
          [field]: value
        }
      }
    }));
  };

  const handleAddCurrency = async () => {
    if (!newCurrency.country || !newCurrency.name || !newCurrency.code) return;
    const updatedCustomCurrencies = [...(settings.customCurrencies || []), { ...newCurrency, isCustom: true }];
    const updatedSettings = { ...settings, customCurrencies: updatedCustomCurrencies };
    
    setSaving(true);
    try {
      await setDoc(doc(db, 'siteSettings', 'global'), updatedSettings, { merge: true });
      setSettings(updatedSettings);
      setIsCurrencyModalOpen(false);
      setNewCurrency({ country: '', name: '', code: '' });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to add currency:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCustomCurrency = async (code: string) => {
    const updatedCustomCurrencies = (settings.customCurrencies || []).filter((c: any) => c.code !== code);
    const updatedSettings = { ...settings, customCurrencies: updatedCustomCurrencies };
    
    setSaving(true);
    try {
      await setDoc(doc(db, 'siteSettings', 'global'), updatedSettings, { merge: true });
      setSettings(updatedSettings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to remove currency:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl pb-12 relative">
      {/* WhatsApp & Currency Form */}
      <div className="bg-surface dark:bg-surface-dark rounded-xl shadow-sm border border-border dark:border-border-dark p-6">
        <h2 className="text-lg font-bold text-text-primary mb-4 flex items-center gap-2">
          Contact & Support Settings
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">WhatsApp Number (with country code)</label>
            <input 
              type="text" 
              value={settings.whatsappNumber || ''} 
              onChange={e=>setSettings({...settings, whatsappNumber: e.target.value})} 
              className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
            />
            <p className="text-xs text-text-muted mt-1">Include country code without +, e.g. 2348012345678</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Support Email Address</label>
            <input 
              type="email" 
              value={settings.supportEmail || ''} 
              onChange={e=>setSettings({...settings, supportEmail: e.target.value})} 
              className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Telegram Group / Channel Link</label>
            <input 
              type="url" 
              value={settings.telegramLink || ''} 
              onChange={e=>setSettings({...settings, telegramLink: e.target.value})} 
              className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">WhatsApp Group / Channel Link</label>
            <input 
              type="url" 
              value={settings.whatsappGroupLink || ''} 
              onChange={e=>setSettings({...settings, whatsappGroupLink: e.target.value})} 
              className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2 flex items-center gap-1">
              <DollarSign className="w-4 h-4"/> Default Currency
            </label>
            <div className="relative">
              <select 
                value={settings.defaultCurrency || 'NGN'} 
                onChange={e=>setSettings({...settings, defaultCurrency: e.target.value})} 
                className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none appearance-none focus:ring-2 focus:ring-primary/50 transition-shadow"
              >
                {allCurrencies.map(c => (
                  <option key={c.code} value={c.code}>{c.name} ({c.code}) - {c.country}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>
          <button 
            onClick={handleSaveSettings}
            disabled={saving} 
            className="bg-primary hover:bg-primary-hover text-white px-6 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4"/> {saving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Settings'}
          </button>
        </div>
      </div>

      <div className="bg-surface dark:bg-surface-dark rounded-xl shadow-sm border border-border dark:border-border-dark p-6">
        <div className="mb-6 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-1">
                <svg className="w-5 h-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> Design & Structure
              </h2>
              <p className="text-sm text-text-muted">Customize website colors, fonts, and layout structure.</p>
            </div>
            <button onClick={handleSaveSettings} disabled={saving} className="bg-primary hover:bg-primary-hover text-white px-5 py-2 rounded-xl text-sm font-medium transition-colors">
              {saving ? 'Saving...' : 'Save Design'}
            </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Color Palette Theme</label>
            <select value={settings.colorPalette || 'Ocean Core'} onChange={e => setSettings({...settings, colorPalette: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary">
              <option value="Ocean Core">1. Ocean Core (Default)</option>
              <option value="Cosmic Indigo">2. Cosmic Indigo</option>
              <option value="Arctic Sky">3. Arctic Sky</option>
              <option value="Terminal Green">4. Terminal Green</option>
              <option value="Solar Dark">5. Solar Dark</option>
              <option value="Neon Rose">6. Neon Rose</option>
              <option value="Slate Professional">7. Slate Professional</option>
              <option value="Blue x Coral">8. Blue x Coral</option>
              <option value="Zinc Minimal">9. Zinc Minimal</option>
              <option value="Nebula">10. Nebula</option>
            </select>
            <p className="text-xs text-text-muted mt-2">Applies globally across the entire website.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Site Name</label>
            <input type="text" placeholder="Turi Socials" value={settings.siteName || ''} onChange={(e) => setSettings({...settings, siteName: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Copyright Year</label>
            <input type="number" placeholder="2026" value={settings.copyrightYear || new Date().getFullYear()} onChange={(e) => setSettings({...settings, copyrightYear: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Site Logo (URL)</label>
            <input type="url" placeholder="https://..." value={settings.siteLogo || ''} onChange={(e) => setSettings({...settings, siteLogo: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
            <p className="text-xs text-text-muted mt-2">Recommended: 150x40px PNG or JPG.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Site Favicon (URL)</label>
            <input type="url" placeholder="https://..." value={settings.site_favicon || ''} onChange={(e) => setSettings({...settings, site_favicon: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
            <p className="text-xs text-text-muted mt-2">Recommended: 32x32px ICO or PNG.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">SEO Meta Description</label>
            <textarea rows={2} value={settings.seo_meta_description || ''} onChange={(e) => setSettings({...settings, seo_meta_description: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary"></textarea>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Affiliate Commission Rate (%)</label>
            <input type="number" min="0" max="100" value={settings.affiliate_commission_rate || 5} onChange={(e) => setSettings({...settings, affiliate_commission_rate: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Layout Style</label>
            <select value={settings.layoutStyle || 'Standard Wide'} onChange={(e) => setSettings({...settings, layoutStyle: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary">
               <option value="Standard Wide">Standard Wide</option>
               <option value="Boxed Container">Boxed Container</option>
               <option value="Sidebar Navigation">Sidebar Navigation</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Number of Products on Home Page</label>
            <input type="number" min="1" value={settings.homeProductsCount || 6} onChange={(e) => setSettings({...settings, homeProductsCount: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Number of Products on Shop Page</label>
            <input type="number" min="1" value={settings.shopProductsCount || 12} onChange={(e) => setSettings({...settings, shopProductsCount: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Site Logo Icon (URL)</label>
            <input type="url" placeholder="https://..." value={settings.siteIcon || ''} onChange={(e) => setSettings({...settings, siteIcon: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
            <p className="text-xs text-text-muted mt-2">Will be shown in front of the site name.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Site Logo Icon Size (px)</label>
            <input type="number" min="16" max="128" value={settings.siteIconSize || 32} onChange={(e) => setSettings({...settings, siteIconSize: e.target.value})} className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-primary mb-2">Site Logo Icon Color</label>
            <input type="color" value={settings.siteIconColor || '#1A73E8'} onChange={(e) => setSettings({...settings, siteIconColor: e.target.value})} className="w-full h-12 bg-background border border-border dark:border-border-dark rounded-xl px-2 py-1 outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer" />
            <p className="text-xs text-text-muted mt-2">Used if no icon URL is provided. Default is primary color.</p>
          </div>
        </div>
      </div>

      {/* Deposit Account Details */}
      <div className="bg-surface dark:bg-surface-dark rounded-xl shadow-sm border border-border dark:border-border-dark p-6">
        <div className="mb-6 flex justify-between items-center flex-wrap gap-4">
          <div>
            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2 mb-1">
              <CreditCard className="w-5 h-5 text-primary"/> Deposit Account Details
            </h2>
            <p className="text-sm text-text-muted">Edit these details and they will appear live on the Wallet page for your users.</p>
          </div>
          <button 
            onClick={handleAddCustomMethod}
            className="flex items-center gap-1 bg-surface-dark/10 hover:bg-surface-dark/20 dark:bg-surface-dark border border-border dark:border-border-dark px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4"/> Add Custom Country/Method
          </button>
        </div>
        
        <div className="flex items-center gap-1 bg-background p-1 rounded-xl mb-6 border border-border dark:border-border-dark w-max overflow-x-auto max-w-full hide-scrollbar">
          {depositTabs.map(tab => (
            <div key={tab} className={`flex items-center rounded-lg transition-colors ${activeDepositTab === tab ? 'bg-surface shadow-sm text-text-primary' : 'text-text-muted hover:text-text-primary'}`}>
              <button 
                onClick={() => setActiveDepositTab(tab)}
                className="px-4 py-2 text-sm font-medium whitespace-nowrap outline-none"
              >
                {tab}
              </button>
              {(settings.customPaymentMethods || []).includes(tab) && (
                <button
                  onClick={() => {
                    if (window.confirm(`Remove ${tab}?`)) {
                      setSettings(prev => ({
                        ...prev,
                        customPaymentMethods: prev.customPaymentMethods.filter(m => m !== tab)
                      }));
                      if (activeDepositTab === tab) setActiveDepositTab('Bank Transfer');
                    }
                  }}
                  className="pr-2 pl-1 py-2 text-error hover:text-error/80"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {activeDepositTab === 'Crypto' ? (
          <div className="space-y-4 mb-6">
            <p className="text-sm text-text-muted mb-4">Add your cryptocurrency addresses. These will be displayed to users when they select Crypto.</p>
            
            {(settings.cryptoWallets || []).map((wallet: any, index: number) => (
              <div key={index} className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-background border border-border dark:border-border-dark p-4 rounded-xl">
                <div className="flex-1">
                  <p className="text-xs text-text-muted mb-1">Coin / Network</p>
                  <p className="font-semibold">{wallet.name}</p>
                </div>
                <div className="flex-2 w-full sm:w-auto overflow-hidden">
                  <p className="text-xs text-text-muted mb-1">Wallet Address</p>
                  <p className="font-mono text-sm break-all">{wallet.address}</p>
                </div>
                <button 
                  onClick={() => {
                    const updated = (settings.cryptoWallets || []).filter((_: any, i: number) => i !== index);
                    setSettings({ ...settings, cryptoWallets: updated });
                  }}
                  className="mt-2 sm:mt-0 px-3 py-1.5 text-xs font-semibold text-error bg-error/10 hover:bg-error/20 rounded-lg transition-colors"
                >
                  Remove
                </button>
              </div>
            ))}
            
            <div className="bg-background/50 border border-border dark:border-border-dark rounded-xl p-4 mt-6">
              <h4 className="font-semibold text-sm mb-3">Add New Crypto</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Coin / Network Name (e.g. USDT TRC20)</label>
                  <input 
                    type="text" 
                    value={newCrypto.name} 
                    onChange={e => setNewCrypto({ ...newCrypto, name: e.target.value })} 
                    className="w-full bg-background border border-border dark:border-border-dark rounded-lg px-3 py-2 outline-none focus:border-primary/50 text-sm" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-secondary mb-1">Wallet Address</label>
                  <input 
                    type="text" 
                    value={newCrypto.address} 
                    onChange={e => setNewCrypto({ ...newCrypto, address: e.target.value })} 
                    className="w-full bg-background border border-border dark:border-border-dark rounded-lg px-3 py-2 outline-none focus:border-primary/50 text-sm" 
                  />
                </div>
              </div>
              <button 
                onClick={() => {
                  if (newCrypto.name && newCrypto.address) {
                    setSettings({ 
                      ...settings, 
                      cryptoWallets: [...(settings.cryptoWallets || []), { ...newCrypto }] 
                    });
                    setNewCrypto({ name: '', address: '' });
                  }
                }}
                disabled={!newCrypto.name || !newCrypto.address}
                className="mt-4 bg-surface hover:bg-surface-dark border border-border text-sm font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
              >
                + Add Crypto
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Bank / Service Name</label>
              <input 
                type="text" 
                value={settings.depositAccounts?.[activeDepositTab]?.bankName || ''} 
                onChange={e=>handleDepositChange('bankName', e.target.value)} 
                className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Account Number / Address (or Payment Link)</label>
              <p className="text-xs text-text-muted mb-2">For automatic gateways like Stripe, Flutterwave or Paystack, you can paste the payment link URL here.</p>
              <input 
                type="text" 
                value={settings.depositAccounts?.[activeDepositTab]?.accountNumber || ''} 
                onChange={e=>handleDepositChange('accountNumber', e.target.value)} 
                className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-primary mb-2">Account / Receiver Name</label>
              <input 
                type="text" 
                value={settings.depositAccounts?.[activeDepositTab]?.accountName || ''} 
                onChange={e=>handleDepositChange('accountName', e.target.value)} 
                className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 transition-shadow" 
              />
            </div>
          </div>
        )}
        <button 
          onClick={handleSaveSettings}
          className="w-full bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2 shadow-sm"
        >
          <Save className="w-5 h-5"/> {saving ? 'Saving...' : saveSuccess ? 'Saved successfully!' : 'Save All Payment Details'}
        </button>
      </div>

      {/* Payment Methods */}
      <div className="bg-surface dark:bg-surface-dark rounded-xl shadow-sm border border-border dark:border-border-dark p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary"/> Payment Methods
            </h2>
            <button className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-1 transition-colors">
              <Plus className="w-4 h-4"/> Add Method
            </button>
        </div>
        <p className="text-sm text-text-muted mb-6">Configure manual bank details, mobile money, and payment gateways per currency/country.</p>

        <div className="space-y-4">
            <div className="border border-border dark:border-border-dark bg-background/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-background/80">
              <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-text-primary">mtnmomo</span>
                  <span className="px-2.5 py-0.5 bg-background border border-border dark:border-border-dark rounded-full text-xs font-semibold text-text-secondary">Bank Transfer</span>
                  <span className="px-2.5 py-0.5 bg-success-light text-success rounded-full text-xs font-semibold tracking-wide">Active</span>
                  <div className="flex items-center gap-1.5 ml-2">
                    <span className="px-2 py-0.5 bg-background border border-border dark:border-border-dark rounded-full text-[10px] uppercase font-bold text-text-muted">GHS</span>
                    <span className="px-2 py-0.5 bg-background border border-border dark:border-border-dark rounded-full text-[10px] uppercase font-bold text-text-muted">GH</span>
                  </div>
              </div>
              <div className="flex items-center gap-1 self-end sm:self-auto">
                  <button className="p-1.5 text-text-muted hover:text-text-primary transition-colors rounded-lg hover:bg-surface"><XCircle className="w-4 h-4"/></button>
                  <button className="p-1.5 text-text-muted hover:text-text-primary transition-colors rounded-lg hover:bg-surface"><Edit2 className="w-4 h-4"/></button>
                  <button className="p-1.5 text-text-muted hover:text-error transition-colors rounded-lg hover:bg-error/10"><Trash2 className="w-4 h-4"/></button>
              </div>
            </div>

            <div className="border border-border dark:border-border-dark bg-background/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-background/80">
              <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-text-primary">Opay</span>
                  <span className="px-2.5 py-0.5 bg-background border border-border dark:border-border-dark rounded-full text-xs font-semibold text-text-secondary">Bank Transfer</span>
                  <span className="px-2.5 py-0.5 bg-success-light text-success rounded-full text-xs font-semibold tracking-wide">Active</span>
              </div>
              <div className="flex items-center gap-1 self-end sm:self-auto">
                  <button className="p-1.5 text-text-muted hover:text-text-primary transition-colors rounded-lg hover:bg-surface"><XCircle className="w-4 h-4"/></button>
                  <button className="p-1.5 text-text-muted hover:text-text-primary transition-colors rounded-lg hover:bg-surface"><Edit2 className="w-4 h-4"/></button>
                  <button className="p-1.5 text-text-muted hover:text-error transition-colors rounded-lg hover:bg-error/10"><Trash2 className="w-4 h-4"/></button>
              </div>
            </div>
        </div>
      </div>

      {/* Currencies */}
      <div className="bg-surface dark:bg-surface-dark rounded-xl shadow-sm border border-border dark:border-border-dark p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary"/> Currencies
            </h2>
            <button 
              onClick={() => setIsCurrencyModalOpen(true)}
              className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <Plus className="w-4 h-4"/> Add Currency
            </button>
        </div>
        
        <div className="overflow-x-auto border border-border dark:border-border-dark rounded-xl">
           <table className="w-full text-left text-sm whitespace-nowrap">
             <thead className="bg-background border-b border-border dark:border-border-dark text-text-muted">
               <tr>
                 <th className="py-3 px-4 font-medium">Country</th>
                 <th className="py-3 px-4 font-medium">Currency Name</th>
                 <th className="py-3 px-4 font-medium">Currency Code</th>
                 <th className="py-3 px-4 font-medium text-right">Actions</th>
               </tr>
             </thead>
             <tbody>
               {allCurrencies.map((curr: any) => (
                 <tr key={curr.code} className={`border-b border-border dark:border-border-dark last:border-0 hover:bg-background/50 ${curr.isCustom ? 'bg-primary/5' : ''}`}>
                   <td className="py-3 px-4 font-medium text-text-primary">{curr.country}</td>
                   <td className="py-3 px-4 text-text-secondary">{curr.name}</td>
                   <td className="py-3 px-4 text-text-primary font-bold">{curr.code}</td>
                   <td className="py-3 px-4 text-right">
                     {curr.isCustom && (
                        <button 
                          onClick={() => handleRemoveCustomCurrency(curr.code)}
                          className="text-error hover:opacity-80 p-1 bg-error/10 rounded-lg transition-opacity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                     )}
                   </td>
                 </tr>
               ))}
             </tbody>
           </table>
        </div>
        <p className="text-xs text-text-muted mt-4">Highlighted rows = custom currencies. Built-in currencies cannot be deleted.</p>
      </div>

      {isCurrencyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
             <div className="flex items-center justify-between p-4 border-b border-border dark:border-border-dark">
                <h3 className="font-bold text-lg">Add New Currency</h3>
                <button onClick={() => setIsCurrencyModalOpen(false)} className="text-text-muted hover:text-text-primary p-2">
                   <XCircle className="w-5 h-5"/>
                </button>
             </div>
             <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Country</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Cameroon"
                    value={newCurrency.country} 
                    onChange={e => setNewCurrency({...newCurrency, country: e.target.value})} 
                    className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Currency Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Central African CFA Franc"
                    value={newCurrency.name} 
                    onChange={e => setNewCurrency({...newCurrency, name: e.target.value})} 
                    className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Currency Code</label>
                  <input 
                    type="text" 
                    placeholder="e.g. XAF"
                    value={newCurrency.code} 
                    onChange={e => setNewCurrency({...newCurrency, code: e.target.value.toUpperCase()})} 
                    className="w-full bg-background border border-border dark:border-border-dark rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary/50 text-text-primary uppercase" 
                  />
                </div>
             </div>
             <div className="p-4 border-t border-border dark:border-border-dark bg-background/50 flex gap-3">
                <button onClick={() => setIsCurrencyModalOpen(false)} className="flex-1 py-2.5 rounded-xl font-medium hover:bg-surface-dark transition-colors border border-transparent hover:border-border">Cancel</button>
                <button 
                  onClick={handleAddCurrency} 
                  disabled={saving || !newCurrency.country || !newCurrency.name || !newCurrency.code} 
                  className="flex-1 py-2.5 bg-primary text-white rounded-xl font-medium shadow-sm hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? 'Adding...' : 'Add Currency'}
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  )
}
