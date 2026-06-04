import { ShieldCheck, Zap, Headphones } from 'lucide-react';

export default function FeaturesSection() {
  const features = [
    {
      icon: <ShieldCheck className="w-6 h-6 text-success" />,
      title: "Secure & Verified",
      description: "Every account is manually checked and verified before listing. 100% guarantee on all purchases."
    },
    {
      icon: <Zap className="w-6 h-6 text-warning" />,
      title: "Instant Delivery",
      description: "Our automated system delivers credentials to your dashboard instantly after successful payment."
    },
    {
      icon: <Headphones className="w-6 h-6 text-primary" />,
      title: "24/7 Support",
      description: "Got an issue? Our dedicated support team is available round the clock via WhatsApp to assist you."
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 -mt-24 relative z-20 mb-16">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map((feature, i) => (
          <div key={i} className="bg-surface dark:bg-surface-dark p-6 rounded-2xl shadow-xl shadow-secondary/5 border border-border dark:border-border-dark flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-background dark:bg-background flex items-center justify-center mb-4 border border-border dark:border-border-dark shadow-inner">
              {feature.icon}
            </div>
            <h3 className="text-lg font-bold text-text-primary mb-2">{feature.title}</h3>
            <p className="text-text-secondary text-sm leading-relaxed">{feature.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
