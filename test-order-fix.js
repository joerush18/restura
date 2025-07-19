// Test script to verify order creation works after schema fix
// Run this script to test the order creation functionality

const testOrderCreation = async () => {
  console.log("🧪 Testing Order Creation After Schema Fix");
  console.log("=".repeat(50));

  try {
    const response = await fetch("http://localhost:3000/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        businessId: "ad7836c0-4650-4ecb-86fb-015789b2afac", // Replace with actual business ID
        orderType: "TAKEAWAY",
        customerName: "Test Customer",
        customerEmail: "test@example.com",
        customerPhone: "+1234567890",
        deliveryAddress: undefined, // Not required for takeaway
        deliveryInstructions: "Test order",
        items: [
          {
            menuId: "c7213d9d-6c2e-45cb-b0ae-501a5009f920", // Replace with actual menu ID
            quantity: 2,
            price: 17.5,
          },
        ],
      }),
    });

    const result = await response.json();

    if (result.success) {
      console.log("✅ Order created successfully!");
      console.log("Order Number:", result.order.orderNumber);
      console.log("Status:", result.order.status);
      console.log("Total:", result.order.total);
      console.log("\n🎉 Schema fix successful! Order creation is working.");
    } else {
      console.log("❌ Failed to create order:", result.error);
    }
  } catch (error) {
    console.error("❌ Error creating test order:", error);
  }
};

// Run the test
testOrderCreation().catch(console.error);
