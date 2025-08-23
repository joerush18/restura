import React from "react";
import Image from "next/image";

interface ChefsSpecialProps {
  dish: {
    id: string;
    title: string;
    description: string;
    price: string;
    image?: string;
    preparationTime?: number;
    categories?: Array<{ id: string; title: string }>;
  };
}

const ChefsSpecial: React.FC<ChefsSpecialProps> = ({ dish }) => {
  if (!dish) return null;

  return (
    <section className="py-20 bg-gradient-to-br from-pink-50 via-white to-pink-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center gap-12">
        {dish.image && (
          <div className="flex-shrink-0 w-full md:w-1/2 rounded-3xl overflow-hidden shadow-xl">
            <img
              src={dish.image}
              alt={dish.title}
              className="w-full h-96 object-cover object-center"
            />
          </div>
        )}
        <div className="flex-1 text-center md:text-left">
          <h2 className="text-4xl font-extrabold text-pink-700 mb-4 flex items-center justify-center md:justify-start gap-2">
            <span role="img" aria-label="chef">
              👨‍🍳
            </span>{" "}
            Chef&apos;s Special
          </h2>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            {dish.title}
          </h3>
          <p className="text-gray-700 mb-4 text-lg">{dish.description}</p>
          <div className="flex items-center justify-center md:justify-start gap-6 mb-4">
            <span className="text-xl font-bold text-pink-600">
              ${dish.price}
            </span>
            {dish.preparationTime && (
              <span className="text-sm bg-pink-100 text-pink-700 px-3 py-1 rounded-full">
                {dish.preparationTime} min
              </span>
            )}
            {dish.categories && dish.categories.length > 0 && (
              <span className="text-xs bg-pink-200 text-pink-800 px-3 py-1 rounded-full">
                {dish.categories[0].title}
              </span>
            )}
          </div>
          <p className="text-pink-500 font-semibold">
            Handpicked by our chef for a truly special experience!
          </p>
        </div>
      </div>
    </section>
  );
};

export default ChefsSpecial;
