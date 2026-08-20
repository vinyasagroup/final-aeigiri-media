"use client";

import {
  Facebook,
  Instagram,
  Youtube,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import Logo from "@/components/common/Logo";
import contactData from "@/data/contact.json";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const platformConfig = {
    Facebook: { icon: Facebook, color: "hover:text-blue-600" },
    Instagram: { icon: Instagram, color: "hover:text-pink-500" },
    YouTube: { icon: Youtube, color: "hover:text-red-500" },
  };

  return (
    <footer className="bg-neutral-900 text-white mt-12">
      {/* Social row at top */}
      <div className="border-b border-neutral-700 bg-neutral-950/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-sm font-semibold tracking-wide text-neutral-200 uppercase">
              Connect With Us
            </h3>
            <div className="flex items-center flex-wrap gap-3">
              {(contactData.socialLinks || []).map((social) => {
                const config = platformConfig[social.platform];
                if (!config) return null;
                const IconComponent = config.icon;
                return (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-center w-10 h-10 rounded-lg bg-neutral-800 text-neutral-400 ${config.color} transition-all duration-200 hover:scale-110`}
                    aria-label={social.platform}
                  >
                    <IconComponent size={18} />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <div className="mb-6">
              <div className="mb-4 inline-flex rounded-xl bg-white p-2 shadow-sm">
                <Logo variant="white" className="max-w-[120px]" />
              </div>
              <p className="text-neutral-300 text-sm leading-relaxed">
                Aeigiri Media brings you reliable updates on state, national, world,
                sports, and business news every day.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center space-x-3 text-sm text-neutral-300">
                <Phone size={16} className="text-primary-400" />
                <span>{contactData.phone}</span>
              </div>
              <div className="flex items-center space-x-3 text-sm text-neutral-300">
                <Mail size={16} className="text-primary-400" />
                <span>{contactData.email}</span>
              </div>
              <div className="flex items-center space-x-3 text-sm text-neutral-300">
                <MapPin size={16} className="text-primary-400" />
                <span>{contactData.address}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-neutral-700 bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between text-sm text-neutral-400">
            <div>
              © {currentYear} Aeigiri Media. All Rights Reserved.
            </div>
            <a 
              href="https://www.vinyasatech.com/"
              target="_blank" 
              rel="noopener noreferrer"
              className="text-neutral-500 hover:text-primary-400 transition-colors text-sm flex items-center gap-1"
            >
              <span>Made by Vinyasa</span>
              <ExternalLink size={10} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
