export default function HowItWorks() {
  const steps = [
    { num: "01", title: "Create Account", desc: "Sign up in seconds and top up your secure wallet." },
    { num: "02", title: "Choose Account", desc: "Browse our inventory of premium, verified digital accounts." },
    { num: "03", title: "Instant Access", desc: "Pay with wallet and receive credentials instantly on your dashboard." }
  ];

  return (
    <section id="how-it-works" className="w-full bg-secondary py-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-text-inverse mb-4">How It Works</h2>
          <p className="text-text-muted">Three simple steps to your new premium account</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative text-center">
          {/* Connecting line for desktop */}
          <div className="hidden md:block absolute top-[40px] left-[15%] w-[70%] h-0.5 bg-border-dark/50 z-0"></div>
          
          {steps.map((step, i) => (
            <div key={i} className="relative z-10 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-secondary-light border-4 border-secondary flex items-center justify-center text-primary text-2xl font-black mb-6 shadow-xl">
                {step.num}
              </div>
              <h3 className="text-xl font-bold text-text-inverse mb-3">{step.title}</h3>
              <p className="text-text-muted text-sm max-w-[250px] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
