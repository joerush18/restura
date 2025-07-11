import React from "react";
import { ChefHat } from "lucide-react";

const LoadingPage = () => {
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-gradient-to-br from-primary/80 via-indigo-400 to-pink-300 animate-gradient-move relative overflow-hidden">
      {/* Animated Blobs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-pink-400 opacity-30 rounded-full filter blur-3xl animate-pulse-slow" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-400 opacity-30 rounded-full filter blur-3xl animate-pulse-slow" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        {/* Glowing Logo */}
        <div className="flex flex-col items-center">
          <div className="relative mb-6">
            <div className="absolute inset-0 rounded-full bg-primary/30 blur-2xl animate-pulse-fast" />
            <ChefHat className="h-20 w-20 text-white drop-shadow-xl animate-bounce-slow relative z-10" />
          </div>
          {/* Animated Text */}
          <h1 className="text-3xl md:text-4xl font-extrabold text-white drop-shadow-lg tracking-tight animate-fade-in-up">
            Restura
          </h1>
          <p className="mt-2 text-lg text-white/80 animate-fade-in-up delay-200">
            Loading your experience...
          </p>
          {/* Animated Dots */}
          <div className="flex space-x-1 mt-4">
            <span className="w-2 h-2 bg-white rounded-full animate-bounce-dot delay-0" />
            <span className="w-2 h-2 bg-white rounded-full animate-bounce-dot delay-150" />
            <span className="w-2 h-2 bg-white rounded-full animate-bounce-dot delay-300" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingPage;

// Tailwind custom animations (add to tailwind.config.js if not present):
// animate-gradient-move, animate-pulse-slow, animate-pulse-fast, animate-bounce-slow, animate-fade-in-up, animate-bounce-dot
