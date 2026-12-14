"use client";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="h-10 rounded-full bg-black px-5 text-sm font-semibold text-white">
      Print
    </button>
  );
}
