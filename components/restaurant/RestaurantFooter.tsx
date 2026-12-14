"use client";

import { Business } from "@prisma/client";
import React from "react";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Sparkles,
  Heart,
  Utensils,
} from "lucide-react";

interface RestaurantFooterProps {
  business: Business & {
    availabilities: any[];
    SocialAccount: any;
  };
  poweredBy?: boolean;
}

const RestaurantFooter = ({ business, poweredBy }: RestaurantFooterProps) => {
  return (
    <footer className="dark bg-background text-foreground relative overflow-hidden">
      {/* Subtle Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        ></div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Restaurant Info */}
          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              {business.logo ? (
                <div className="relative">
                  <div className="absolute inset-0 bg-background/10 rounded-full blur-sm"></div>
                  <img
                    src={business.logo}
                    alt={business.name || "Restaurant"}
                    className="relative h-12 w-12 rounded-full object-cover border-2 border-foreground/20"
                  />
                </div>
              ) : (
                <div className="h-12 w-12 bg-primary rounded-full flex items-center justify-center">
                  <Utensils className="h-6 w-6 text-primary-foreground" />
                </div>
              )}
              <div>
                <h3 className="text-xl font-bold text-foreground">
                  {business.name || "Restaurant"}
                </h3>
                <p className="text-sm text-foreground/60">
                  Fine Dining Experience
                </p>
              </div>
            </div>

            <p className="text-foreground/70 leading-relaxed text-sm">
              {business.description ||
                "Delicious food made with fresh ingredients and authentic flavors. Experience culinary excellence in every bite."}
            </p>

            {/* Social Media */}
            {business.SocialAccount && (
              <div className="flex space-x-3">
                {business.SocialAccount.facebook && (
                  <a
                    href={business.SocialAccount.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-2.5 bg-background/10 backdrop-blur-sm rounded-lg hover:bg-background/20 transition-all duration-300 transform hover:scale-110"
                  >
                    <Facebook className="h-4 w-4 text-foreground group-hover:text-primary transition-colors" />
                  </a>
                )}

                {business.SocialAccount.instagram && (
                  <a
                    href={business.SocialAccount.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-2.5 bg-background/10 backdrop-blur-sm rounded-lg hover:bg-background/20 transition-all duration-300 transform hover:scale-110"
                  >
                    <Instagram className="h-4 w-4 text-foreground group-hover:text-primary transition-colors" />
                  </a>
                )}

                {business.SocialAccount.twitter && (
                  <a
                    href={business.SocialAccount.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-2.5 bg-background/10 backdrop-blur-sm rounded-lg hover:bg-background/20 transition-all duration-300 transform hover:scale-110"
                  >
                    <Twitter className="h-4 w-4 text-foreground group-hover:text-primary transition-colors" />
                  </a>
                )}

                {business.SocialAccount.linkedin && (
                  <a
                    href={business.SocialAccount.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-2.5 bg-background/10 backdrop-blur-sm rounded-lg hover:bg-background/20 transition-all duration-300 transform hover:scale-110"
                  >
                    <Linkedin className="h-4 w-4 text-foreground group-hover:text-primary transition-colors" />
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-bold mb-6 flex items-center space-x-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <span>Quick Links</span>
            </h4>
            <ul className="space-y-3">
              <li>
                <a
                  href="#menu"
                  className="text-foreground/70 hover:text-foreground transition-all duration-300 flex items-center space-x-2 group"
                >
                  <div className="w-1 h-1 bg-primary rounded-full group-hover:w-2 transition-all duration-300"></div>
                  <span>Our Menu</span>
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  className="text-foreground/70 hover:text-foreground transition-all duration-300 flex items-center space-x-2 group"
                >
                  <div className="w-1 h-1 bg-primary rounded-full group-hover:w-2 transition-all duration-300"></div>
                  <span>About Us</span>
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  className="text-foreground/70 hover:text-foreground transition-all duration-300 flex items-center space-x-2 group"
                >
                  <div className="w-1 h-1 bg-primary rounded-full group-hover:w-2 transition-all duration-300"></div>
                  <span>Contact</span>
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-foreground/70 hover:text-foreground transition-all duration-300 flex items-center space-x-2 group"
                >
                  <div className="w-1 h-1 bg-primary rounded-full group-hover:w-2 transition-all duration-300"></div>
                  <span>Book Table</span>
                </a>
              </li>
              <li>
                <a
                  href="#"
                  className="text-foreground/70 hover:text-foreground transition-all duration-300 flex items-center space-x-2 group"
                >
                  <div className="w-1 h-1 bg-primary rounded-full group-hover:w-2 transition-all duration-300"></div>
                  <span>Order Online</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-lg font-bold mb-6 flex items-center space-x-2">
              <Phone className="h-5 w-5 text-primary" />
              <span>Contact Info</span>
            </h4>
            <div className="space-y-4">
              {business.address && (
                <div className="flex items-start space-x-3 group">
                  <div className="p-2 bg-primary/20 rounded-lg group-hover:bg-primary/30 transition-all duration-300">
                    <MapPin className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-foreground/70 group-hover:text-foreground transition-colors text-sm">
                    {business.address}
                  </span>
                </div>
              )}

              {business.phone && (
                <div className="flex items-center space-x-3 group">
                  <div className="p-2 bg-primary/20 rounded-lg group-hover:bg-primary/30 transition-all duration-300">
                    <Phone className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-foreground/70 group-hover:text-foreground transition-colors text-sm">
                    {business.phone}
                  </span>
                </div>
              )}

              {business.email && (
                <div className="flex items-center space-x-3 group">
                  <div className="p-2 bg-primary/20 rounded-lg group-hover:bg-primary/30 transition-all duration-300">
                    <Mail className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-foreground/70 group-hover:text-foreground transition-colors text-sm">
                    {business.email}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Opening Hours */}
          <div>
            <h4 className="text-lg font-bold mb-6 flex items-center space-x-2">
              <Clock className="h-5 w-5 text-primary" />
              <span>Opening Hours</span>
            </h4>
            {business.availabilities && business.availabilities.length > 0 ? (
              <div className="space-y-3">
                {business.availabilities.map(
                  (availability: any, index: number) => (
                    <div
                      key={index}
                      className="flex justify-between items-center p-3 bg-background/5 rounded-lg hover:bg-background/10 transition-all duration-300"
                    >
                      <span className="text-foreground/70 font-medium text-sm">
                        {availability.day}
                      </span>
                      <span className="text-foreground font-semibold text-sm">
                        {availability.start} - {availability.end}
                      </span>
                    </div>
                  )
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-3 p-3 bg-background/5 rounded-lg">
                <Clock className="h-4 w-4 text-primary" />
                <span className="text-foreground/70 text-sm">
                  Contact for hours
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-foreground/10 mt-12 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <Heart className="h-4 w-4 text-[hsl(var(--chart-4))]" />
              <p className="text-foreground/60 text-sm">
                © {new Date().getFullYear()} {business.name || "Restaurant"}.
                Made with love.
              </p>
              {poweredBy && (
                <span className="ml-2 text-xs text-primary font-semibold">
                  Powered by Restura
                </span>
              )}
            </div>
            <div className="flex space-x-6">
              <a
                href="#"
                className="text-foreground/60 hover:text-foreground text-sm transition-all duration-300 hover:scale-105"
              >
                Privacy Policy
              </a>
              <a
                href="#"
                className="text-foreground/60 hover:text-foreground text-sm transition-all duration-300 hover:scale-105"
              >
                Terms of Service
              </a>
              <a
                href="#"
                className="text-foreground/60 hover:text-foreground text-sm transition-all duration-300 hover:scale-105"
              >
                Cookie Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default RestaurantFooter;
