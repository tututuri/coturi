import { Link } from 'react-router';
import { Sparkles, ArrowRight } from 'lucide-react';

export default function HeroSection() {
  return (
    <section className="relative w-full min-h-[500px] bg-gradient-to-br from-secondary to-secondary-light flex items-center justify-center pt-14 md:pt-16 pb-32">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
      
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface/10 border border-surface/20 text-text-inverse text-xs font-medium mb-6 backdrop-blur-md">
          <Sparkles className="w-3 h-3 text-warning" />
          Trusted by thousands
        </div>
        
        <h1 className="text-4xl md:text-6xl font-extrabold text-text-inverse tracking-tight mb-6 max-w-3xl leading-tight">
          Buy Premium Digital <span className="text-primary">Accounts</span> Instantly
        </h1>
        
        <p className="text-base md:text-xl text-text-muted max-w-2xl mb-10 leading-relaxed font-light">
          Secure, instant delivery. Verified accounts ready to use. No hassle, no waiting. Level up your digital presence today.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <Link to="/products" className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white px-8 py-4 rounded-xl font-medium transition-all shadow-lg hover:shadow-primary/25">
            Browse Accounts <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="#how-it-works" className="w-full sm:w-auto flex items-center justify-center bg-transparent hover:bg-surface/10 text-text-inverse px-8 py-4 rounded-xl font-medium transition-all border border-surface/20">
            Learn More
          </Link>
        </div>
      </div>
    </section>
  );
}
