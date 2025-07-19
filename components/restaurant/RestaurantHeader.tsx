"use client";

import { Business } from "@prisma/client";
import React, { useState, useEffect } from "react";
import { Button } from "@restura/components/ui/button";
import { Badge } from "@restura/components/ui/badge";
import { Menu, X, ShoppingCart, Sparkles } from "lucide-react";
import { useCart } from "./CartProvider";
import CartModal from "./CartModal";

interface RestaurantHeaderProps {
  business: Business & {
    availabilities: any[];
    SocialAccount: any;
  };
}

const RestaurantHeader = ({ business }: RestaurantHeaderProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { getItemCount } = useCart();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-lg border-b border-gray-200/50"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          {/* Logo and Name */}
          <div className="flex items-center space-x-3">
            {business.logo ? (
              <div className="relative">
                <div className="absolute inset-0 bg-primary/10 rounded-full blur-sm"></div>
                <img
                  src={business.logo}
                  alt={business.name || "Restaurant"}
                  className="relative h-10 w-10 rounded-full object-cover border-2 border-white/30 shadow-md"
                />
              </div>
            ) : (
              <div className="h-10 w-10 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center shadow-md">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
            )}
            <div>
              <h1
                className={`text-xl font-bold transition-colors duration-300 ${
                  isScrolled ? "text-gray-900" : "text-white"
                }`}
              >
                {business.name || "Restaurant"}
              </h1>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-8">
            <a
              href="#menu"
              className={`text-sm font-medium transition-all duration-300 hover:scale-105 ${
                isScrolled
                  ? "text-gray-700 hover:text-primary"
                  : "text-white/90 hover:text-white"
              }`}
            >
              Menu
            </a>
            <a
              href="#about"
              className={`text-sm font-medium transition-all duration-300 hover:scale-105 ${
                isScrolled
                  ? "text-gray-700 hover:text-primary"
                  : "text-white/90 hover:text-white"
              }`}
            >
              About
            </a>
            <a
              href="#contact"
              className={`text-sm font-medium transition-all duration-300 hover:scale-105 ${
                isScrolled
                  ? "text-gray-700 hover:text-primary"
                  : "text-white/90 hover:text-white"
              }`}
            >
              Contact
            </a>

            {/* Cart Button */}
            <CartModal
              business={business}
              trigger={
                <Button
                  size="sm"
                  className="text-sm font-medium px-4 py-2 rounded-lg bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white shadow-md transform hover:scale-105 transition-all duration-300 relative"
                >
                  <ShoppingCart className="h-4 w-4 mr-1.5" />
                  Cart
                  {getItemCount() > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500 text-white">
                      {getItemCount()}
                    </Badge>
                  )}
                </Button>
              }
            />
          </nav>

          {/* Mobile Menu Button */}
          <div className="lg:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleMenu}
              className={`p-2 rounded-lg transition-all duration-300 ${
                isScrolled ? "hover:bg-gray-100" : "hover:bg-white/10"
              }`}
            >
              {isMenuOpen ? (
                <X
                  className={`h-5 w-5 ${
                    isScrolled ? "text-gray-700" : "text-white"
                  }`}
                />
              ) : (
                <Menu
                  className={`h-5 w-5 ${
                    isScrolled ? "text-gray-700" : "text-white"
                  }`}
                />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div
            className={`lg:hidden py-6 border-t ${
              isScrolled
                ? "border-gray-200 bg-white/95"
                : "border-white/10 bg-black/20 backdrop-blur-md"
            }`}
          >
            <nav className="flex flex-col space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <a
                  href="#menu"
                  className={`text-sm font-medium py-3 px-4 rounded-lg transition-all duration-300 ${
                    isScrolled
                      ? "text-gray-700 hover:text-primary hover:bg-gray-50"
                      : "text-white/90 hover:text-white hover:bg-white/10"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  Menu
                </a>
                <a
                  href="#about"
                  className={`text-sm font-medium py-3 px-4 rounded-lg transition-all duration-300 ${
                    isScrolled
                      ? "text-gray-700 hover:text-primary hover:bg-gray-50"
                      : "text-white/90 hover:text-white hover:bg-white/10"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  About
                </a>
                <a
                  href="#contact"
                  className={`text-sm font-medium py-3 px-4 rounded-lg transition-all duration-300 ${
                    isScrolled
                      ? "text-gray-700 hover:text-primary hover:bg-gray-50"
                      : "text-white/90 hover:text-white hover:bg-white/10"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  Contact
                </a>
              </div>

              {/* Mobile Cart Button */}
              <div className="pt-4">
                <CartModal
                  business={business}
                  trigger={
                    <Button
                      size="sm"
                      className="w-full text-sm font-medium py-3 rounded-lg bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 text-white shadow-md transform hover:scale-105 transition-all duration-300 relative"
                    >
                      <ShoppingCart className="h-4 w-4 mr-1.5" />
                      Cart
                      {getItemCount() > 0 && (
                        <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500 text-white">
                          {getItemCount()}
                        </Badge>
                      )}
                    </Button>
                  }
                />
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default RestaurantHeader;
