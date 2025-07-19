import React from "react";

interface MostOrderedDishesProps {
  dishes: Array<{
    id: string;
    title: string;
    description: string;
    price: string;
    image?: string;
    categories?: Array<{ id: string; title: string }>;
    orderCount: number;
  }>;
}

const MostOrderedDishes: React.FC<MostOrderedDishesProps> = ({ dishes }) => {
  if (!dishes || dishes.length === 0) return null;

  return (
    <section className="py-20 bg-gradient-to-br from-yellow-50 via-white to-yellow-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="inline-flex items-center space-x-2 mb-4">
            <span className="text-yellow-500 font-semibold">Most Ordered</span>
          </div>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Most Popular Dishes
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            These dishes are loved by our customers and ordered the most. Try
            them out!
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          {dishes.map((dish) => (
            <div
              key={dish.id}
              className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden border border-yellow-100 group"
            >
              {dish.image && (
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={dish.image}
                    alt={dish.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute top-2 left-2 bg-yellow-500 text-white px-3 py-1 rounded-full text-xs font-semibold shadow">
                    {dish.orderCount} ordered
                  </div>
                </div>
              )}
              <div className="p-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {dish.title}
                </h3>
                <p className="text-gray-600 mb-4 line-clamp-2">
                  {dish.description}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-yellow-600">
                    ${dish.price}
                  </span>
                  {dish.categories && dish.categories.length > 0 && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full">
                      {dish.categories[0].title}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MostOrderedDishes;
