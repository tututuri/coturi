import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Mail, MessageCircle, Send } from 'lucide-react';
import { Link } from 'react-router';

export default function SupportPage() {
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSettings() {
      try {
        const d = await getDoc(doc(db, 'siteSettings', 'global'));
        if (d.exists()) {
          setSettings(d.data());
        }
      } catch (err) {
        console.error(err);
      }
      setLoading(false);
    }
    loadSettings();
  }, []);

  if (loading) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  const email = settings?.supportEmail;
  const whatsapp = settings?.whatsappNumber;
  const whatsappGroup = settings?.whatsappGroupLink;
  const telegram = settings?.telegramLink;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-text-primary mb-3">How can we help?</h1>
        <p className="text-text-secondary">Choose a channel below to get in touch with our support team.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 max-w-2xl mx-auto">
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-6 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl hover:border-[#25D366] hover:shadow-sm transition-all group"
          >
            <div className="w-12 h-12 rounded-full bg-[#25D366]/10 flex items-center justify-center text-[#25D366] group-hover:bg-[#25D366] group-hover:text-white transition-colors">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-text-primary">WhatsApp Support</h3>
              <p className="text-sm text-text-muted">Chat with us instantly</p>
            </div>
          </a>
        )}

        {telegram && (
          <a
            href={telegram}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-6 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl hover:border-[#0088cc] hover:shadow-sm transition-all group"
          >
            <div className="w-12 h-12 rounded-full bg-[#0088cc]/10 flex items-center justify-center text-[#0088cc] group-hover:bg-[#0088cc] group-hover:text-white transition-colors">
              <Send className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-text-primary">Telegram Support</h3>
              <p className="text-sm text-text-muted">Join our Telegram</p>
            </div>
          </a>
        )}

        {email && (
          <a
            href={`mailto:${email}`}
            className="flex items-center gap-4 p-6 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl hover:border-primary hover:shadow-sm transition-all group"
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-text-primary">Email Support</h3>
              <p className="text-sm text-text-muted">Send us an email</p>
            </div>
          </a>
        )}

        {whatsappGroup && (
          <a
            href={whatsappGroup}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-6 bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-2xl hover:border-[#25D366] hover:shadow-sm transition-all group"
          >
            <div className="w-12 h-12 rounded-full bg-[#25D366]/10 flex items-center justify-center text-[#25D366] group-hover:bg-[#25D366] group-hover:text-white transition-colors">
              <MessageCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-text-primary">WhatsApp Group</h3>
              <p className="text-sm text-text-muted">Join the community</p>
            </div>
          </a>
        )}
      </div>

      <div className="mt-12 text-center text-sm text-text-muted bg-surface dark:bg-surface-dark border border-border dark:border-border-dark rounded-xl p-6 max-w-2xl mx-auto">
        Our support team typically responds within a few minutes during business hours. For order-related inquiries, please have your Order ID ready or mention the transaction details.
      </div>
    </div>
  );
}
