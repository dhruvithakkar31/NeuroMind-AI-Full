import { Link } from "react-router-dom";
import { Logo } from "../Logo";
import { Twitter, Github, Linkedin, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-brand-dark border-t border-white/5">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Logo size={36} textClass="text-white" />
            <p className="mt-4 text-sm text-white/50 leading-relaxed">Next-generation platform decoding the human brain with precision AI, advanced neuroscience, and biosignal intelligence.</p>
            <div className="flex gap-3 mt-5">
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-brand-accent transition"><Twitter size={16} /></a>
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-brand-accent transition"><Github size={16} /></a>
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-brand-accent transition"><Linkedin size={16} /></a>
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-white/60 hover:text-brand-accent transition"><Mail size={16} /></a>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Platform</h4>
            <ul className="space-y-2">
              <li><Link to="/dashboard" className="text-sm text-white/50 hover:text-brand-accent transition">Dashboard</Link></li>
              <li><Link to="/brain-map" className="text-sm text-white/50 hover:text-brand-accent transition">Brain Mapping</Link></li>
              <li><Link to="/frequency" className="text-sm text-white/50 hover:text-brand-accent transition">Frequency Analyzer</Link></li>
              <li><Link to="/sleep" className="text-sm text-white/50 hover:text-brand-accent transition">Sleep Staging</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Resources</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="text-sm text-white/50 hover:text-brand-accent transition">About Us</Link></li>
              <li><Link to="/documentation" className="text-sm text-white/50 hover:text-brand-accent transition">Documentation</Link></li>
              <li><Link to="/features" className="text-sm text-white/50 hover:text-brand-accent transition">Features</Link></li>
              <li><Link to="/contact" className="text-sm text-white/50 hover:text-brand-accent transition">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Get in Touch</h4>
            <ul className="space-y-2">
              <li className="text-sm text-white/50">research@neuromind.ai</li>
              <li className="text-sm text-white/50">+1 (555) 012-3456</li>
              <li className="text-sm text-white/50">San Francisco, CA</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/40">© 2026 NeuroMind AI. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="text-xs text-white/40 hover:text-brand-accent transition">Privacy Policy</a>
            <a href="#" className="text-xs text-white/40 hover:text-brand-accent transition">Terms of Service</a>
            <a href="#" className="text-xs text-white/40 hover:text-brand-accent transition">Disclaimer</a>
          </div>
        </div>
      </div>
    </footer>
  );
}