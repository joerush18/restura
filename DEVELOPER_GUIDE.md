# 🚀 Restura Developer Guide

> **Comprehensive technical documentation for developers joining the Restura team**

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture & Design Patterns](#architecture--design-patterns)
3. [Development Environment Setup](#development-environment-setup)
4. [Code Standards & Best Practices](#code-standards--best-practices)
5. [Database Design & Prisma](#database-design--prisma)
6. [API Design & Implementation](#api-design--implementation)
7. [Component Architecture](#component-architecture)
8. [State Management](#state-management)
9. [Authentication & Security](#authentication--security)
10. [Testing Strategy](#testing-strategy)
11. [Performance Optimization](#performance-optimization)
12. [Deployment & DevOps](#deployment--devops)
13. [Troubleshooting](#troubleshooting)
14. [Contributing Guidelines](#contributing-guidelines)

---

## 🎯 Project Overview

### **What is Restura?**

Restura is a comprehensive restaurant management platform built with modern web technologies. It serves as both a restaurant dashboard for owners/staff and a customer-facing ordering system.

### **Key Business Domains**

- **Restaurant Management**: Business profiles, menu management, staff coordination
- **Order Processing**: Real-time order tracking, payment processing, delivery management
- **Customer Experience**: Public menus, online ordering, table reservations
- **Analytics & Reporting**: Business insights, performance metrics, financial reporting

### **Technical Philosophy**

- **Type Safety First**: Comprehensive TypeScript usage with strict configurations
- **Performance Driven**: Optimized for speed and scalability
- **Developer Experience**: Clean, maintainable code with comprehensive documentation
- **Security Focused**: Enterprise-grade security and data protection

---

## 🏗️ Architecture & Design Patterns

### **System Architecture**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (Next.js)     │◄──►│   (API Routes)  │◄──►│   (PostgreSQL)  │
│                 │    │                 │    │                 │
│ • React 18      │    │ • Serverless    │    │ • Prisma ORM    │
│ • TypeScript    │    │ • Edge Runtime  │    │ • Migrations    │
│ • Tailwind CSS  │    │ • Auth Middleware│   │ • Indexing      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### **Design Patterns Used**

#### **1. Repository Pattern**

```typescript
// Example: Menu management
export class MenuRepository {
  async createMenu(data: CreateMenuData): Promise<Menu> {
    return await prismadb.menu.create({ data });
  }

  async getMenusByBusiness(businessId: string): Promise<Menu[]> {
    return await prismadb.menu.findMany({
      where: { businessId },
      include: { categories: true },
    });
  }
}
```

#### **2. Service Layer Pattern**

```typescript
// Example: Order processing service
export class OrderService {
  constructor(
    private orderRepo: OrderRepository,
    private notificationService: NotificationService
  ) {}

  async processOrder(orderData: CreateOrderData): Promise<Order> {
    const order = await this.orderRepo.create(orderData);
    await this.notificationService.notifyKitchen(order);
    return order;
  }
}
```

#### **3. Component Composition Pattern**

```typescript
// Example: Dashboard layout composition
const DashboardLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-gray-50">
    <NavigationSidebar />
    <main className="ml-64 p-6">
      <Header />
      {children}
    </main>
  </div>
);
```

---

## 🛠️ Development Environment Setup

### **Prerequisites Installation**

#### **1. Node.js & Yarn**

```bash
# Install Node.js 18.17+ from https://nodejs.org/
# Install Yarn
npm install -g yarn

# Verify installations
node --version  # Should be 18.17+
yarn --version  # Should be 1.22+
```

#### **2. Database Setup**

```bash
# Install PostgreSQL locally or use cloud service
# For local development:
brew install postgresql  # macOS
sudo apt-get install postgresql  # Ubuntu

# Start PostgreSQL service
brew services start postgresql
```

#### **3. IDE Configuration**

```json
// .vscode/settings.json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "typescript.suggest.autoImports": true,
  "emmet.includeLanguages": {
    "typescript": "html",
    "typescriptreact": "html"
  }
}
```

### **Project Setup Commands**

```bash
# Clone and setup
git clone https://github.com/your-username/restura.git
cd restura

# Install dependencies
yarn install

# Environment configuration
cp .env.example .env.local
# Edit .env.local with your local database and Clerk credentials

# Database setup
yarn prisma generate
yarn prisma db push

# Start development
yarn dev
```

---

## 📝 Code Standards & Best Practices

### **TypeScript Standards**

#### **1. Strict Type Definitions**

```typescript
// ✅ Good: Explicit types with interfaces
interface OrderItem {
  id: string;
  menuId: string;
  quantity: number;
  price: number;
  total: number;
}

// ❌ Bad: Using 'any' type
const processOrder = (orderData: any) => { ... }
```

#### **2. Generic Components**

```typescript
// ✅ Good: Generic form components
interface FormProps<T extends FieldValues> {
  form: UseFormReturn<T>;
  onSubmit: (data: T) => void;
}

const FormComponent = <T extends FieldValues>({
  form,
  onSubmit,
}: FormProps<T>) => {
  // Component implementation
};
```

#### **3. Union Types for State**

```typescript
// ✅ Good: Discriminated unions
type OrderStatus =
  | { status: "PENDING"; timestamp: Date }
  | { status: "PREPARING"; startedAt: Date }
  | { status: "READY"; completedAt: Date }
  | { status: "DELIVERED"; deliveredAt: Date };
```

### **React Best Practices**

#### **1. Custom Hooks**

```typescript
// ✅ Good: Custom hook for business data
export const useBusiness = (businessId: string) => {
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBusiness = async () => {
      try {
        const data = await getBusinessById(businessId);
        setBusiness(data);
      } catch (error) {
        console.error("Failed to fetch business:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBusiness();
  }, [businessId]);

  return { business, loading };
};
```

#### **2. Component Composition**

```typescript
// ✅ Good: Flexible component composition
interface CardProps {
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

const Card = ({ title, children, actions, className }: CardProps) => (
  <div className={cn("bg-white rounded-lg shadow-sm border", className)}>
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">{title}</h3>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  </div>
);
```

### **CSS & Styling Standards**

#### **1. Tailwind CSS Classes**

```typescript
// ✅ Good: Consistent spacing and responsive design
const Button = ({ variant = "primary", children, ...props }: ButtonProps) => (
  <button
    className={cn(
      "px-4 py-2 rounded-lg font-medium transition-all duration-200",
      "focus:outline-none focus:ring-2 focus:ring-offset-2",
      "disabled:opacity-50 disabled:cursor-not-allowed",
      {
        "bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500":
          variant === "primary",
        "bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500":
          variant === "secondary",
        "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500":
          variant === "danger",
      }
    )}
    {...props}
  >
    {children}
  </button>
);
```

#### **2. Responsive Design**

```typescript
// ✅ Good: Mobile-first responsive design
<div
  className="
  grid 
  grid-cols-1 
  md:grid-cols-2 
  lg:grid-cols-3 
  xl:grid-cols-4 
  gap-4 
  md:gap-6 
  lg:gap-8
"
>
  {/* Grid items */}
</div>
```

---

## 🗄️ Database Design & Prisma

### **Database Schema Overview**

#### **Core Entities**

```prisma
// Business - Central entity for restaurant management
model Business {
  id                 String          @id @default(uuid())
  email              String          @unique
  name               String?
  type               String?
  ownerId            String          // Clerk user ID

  // Relations
  categories         Category[]
  menues            Menu[]
  orders            Order[]
  tables            Table[]
  bookings          Booking[]

  @@map("businesses")
}

// Menu - Restaurant menu items
model Menu {
  id              String      @id @default(uuid())
  title           String
  description     String
  price           String
  image           String?
  isAvailable     Boolean     @default(true)
  businessId      String

  // Relations
  business        Business    @relation(fields: [businessId], references: [id])
  categories     Category[]  @relation("CategoryToMenu")
  orderItems     OrderItem[]

  @@index([businessId])
  @@map("menues")
}

// Order - Customer orders
model Order {
  id                   String      @id @default(uuid())
  orderNumber          String      @unique
  status               OrderStatus @default(PENDING)
  orderType            OrderType   @default(DINE_IN)
  total                Float
  customerName         String
  customerEmail        String
  businessId           String

  // Relations
  business             Business    @relation(fields: [businessId], references: [id])
  orderItems           OrderItem[]

  @@index([businessId])
  @@map("orders")
}
```

### **Prisma Best Practices**

#### **1. Efficient Queries**

```typescript
// ✅ Good: Include only necessary relations
const menuWithCategories = await prismadb.menu.findMany({
  where: { businessId, isAvailable: true },
  include: {
    categories: {
      select: { id: true, title: true },
    },
  },
  orderBy: { title: "asc" },
});

// ❌ Bad: Including unnecessary data
const menuWithEverything = await prismadb.menu.findMany({
  include: { business: true, orderItems: true, categories: true },
});
```

#### **2. Transaction Handling**

```typescript
// ✅ Good: Atomic operations with transactions
const createOrderWithItems = async (orderData: CreateOrderData) => {
  return await prismadb.$transaction(async (tx) => {
    // Create order
    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        total: orderData.total,
        customerName: orderData.customerName,
        businessId: orderData.businessId,
      },
    });

    // Create order items
    const orderItems = await Promise.all(
      orderData.items.map((item) =>
        tx.orderItem.create({
          data: {
            orderId: order.id,
            menuId: item.menuId,
            quantity: item.quantity,
            price: item.price,
          },
        })
      )
    );

    return { order, orderItems };
  });
};
```

#### **3. Database Indexing**

```prisma
// ✅ Good: Strategic indexing for performance
model Order {
  id          String      @id @default(uuid())
  businessId  String
  status      OrderStatus
  createdAt   DateTime    @default(now())

  @@index([businessId, status])  // Composite index for business orders by status
  @@index([createdAt])           // Index for date-based queries
}
```

---

## 🔌 API Design & Implementation

### **API Route Structure**

#### **1. RESTful Endpoints**

```typescript
// ✅ Good: Consistent API structure
// GET /api/orders?businessId=123&status=pending
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const status = searchParams.get("status");

    if (!businessId) {
      return NextResponse.json(
        { error: "Business ID is required" },
        { status: 400 }
      );
    }

    const orders = await getOrdersByBusiness(businessId, status);
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

#### **2. Error Handling**

```typescript
// ✅ Good: Comprehensive error handling
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validation
    const validationResult = orderSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validationResult.error.errors,
        },
        { status: 400 }
      );
    }

    // Business logic
    const order = await createOrder(validationResult.data);

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError) {
      return NextResponse.json(
        { error: "Database operation failed" },
        { status: 500 }
      );
    }

    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
```

### **API Security**

#### **1. Authentication Middleware**

```typescript
// ✅ Good: Protected API routes
export async function GET(request: NextRequest) {
  try {
    const { userId } = auth();

    if (!userId) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Verify user has access to this business
    const businessId = searchParams.get("businessId");
    const hasAccess = await verifyBusinessAccess(userId, businessId);

    if (!hasAccess) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // Continue with request...
  } catch (error) {
    // Error handling...
  }
}
```

#### **2. Rate Limiting**

```typescript
// ✅ Good: API rate limiting
import { rateLimit } from "@/lib/rate-limit";

const limiter = rateLimit({
  interval: 60 * 1000, // 1 minute
  uniqueTokenPerInterval: 500,
});

export async function POST(request: NextRequest) {
  try {
    const { success } = await limiter.check(request, 10, "CACHE_TOKEN");

    if (!success) {
      return NextResponse.json(
        { error: "Rate limit exceeded" },
        { status: 429 }
      );
    }

    // Continue with request...
  } catch (error) {
    // Error handling...
  }
}
```

---

## 🧩 Component Architecture

### **Component Hierarchy**

#### **1. Layout Components**

```typescript
// ✅ Good: Consistent layout structure
const DashboardLayout = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-gray-50">
    <NavigationSidebar />
    <main className="ml-64 p-6">
      <Header />
      <div className="space-y-6">{children}</div>
    </main>
  </div>
);

// Usage
const OrdersPage = () => (
  <DashboardLayout>
    <OrdersHeader />
    <OrdersTable />
    <OrdersPagination />
  </DashboardLayout>
);
```

#### **2. Reusable UI Components**

```typescript
// ✅ Good: Flexible, composable components
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = "primary", size = "md", loading, icon, children, ...props },
    ref
  ) => (
    <button
      ref={ref}
      className={cn(
        buttonVariants({ variant, size }),
        loading && "opacity-50 cursor-not-allowed"
      )}
      disabled={loading}
      {...props}
    >
      {loading && <Spinner className="mr-2 h-4 w-4" />}
      {icon && <span className="mr-2">{icon}</span>}
      {children}
    </button>
  )
);
Button.displayName = "Button";
```

### **State Management Patterns**

#### **1. Local State with useState**

```typescript
// ✅ Good: Simple local state management
const OrderForm = () => {
  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    items: [],
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      await createOrder(formData);
      // Handle success
    } catch (error) {
      setErrors({ submit: "Failed to create order" });
    } finally {
      setLoading(false);
    }
  };

  // Component JSX...
};
```

#### **2. Server State with React Query**

```typescript
// ✅ Good: Server state management
const useOrders = (businessId: string, filters: OrderFilters) => {
  return useQuery({
    queryKey: ["orders", businessId, filters],
    queryFn: () => getOrdersByBusiness(businessId, filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 30 * 1000, // 30 seconds for real-time updates
  });
};

const OrdersPage = () => {
  const { data: orders, isLoading, error } = useOrders(businessId, filters);

  if (isLoading) return <OrdersSkeleton />;
  if (error) return <ErrorMessage error={error} />;

  return <OrdersTable orders={orders} />;
};
```

---

## 🔐 Authentication & Security

### **Clerk Integration**

#### **1. Authentication Setup**

```typescript
// ✅ Good: Protected route wrapper
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <LoadingSpinner />;
  }

  if (!isSignedIn) {
    return <SignIn />;
  }

  return <>{children}</>;
};

// Usage in layout
const DashboardLayout = () => (
  <ProtectedRoute>
    <NavigationSidebar />
    <main>{/* Dashboard content */}</main>
  </ProtectedRoute>
);
```

#### **2. Role-Based Access Control**

```typescript
// ✅ Good: Role-based component rendering
const useUserRole = (businessId: string) => {
  const { user } = useUser();

  return useQuery({
    queryKey: ["userRole", businessId, user?.id],
    queryFn: () => getUserRole(businessId, user?.id),
    enabled: !!user?.id && !!businessId,
  });
};

const AdminOnly = ({
  children,
  businessId,
}: {
  children: React.ReactNode;
  businessId: string;
}) => {
  const { data: role } = useUserRole(businessId);

  if (role !== "ADMIN") {
    return null;
  }

  return <>{children}</>;
};
```

### **Security Best Practices**

#### **1. Input Validation**

```typescript
// ✅ Good: Zod schema validation
import { z } from "zod";

const createOrderSchema = z.object({
  customerName: z.string().min(1, "Name is required").max(100),
  customerEmail: z.string().email("Invalid email address"),
  items: z
    .array(
      z.object({
        menuId: z.string().uuid("Invalid menu item"),
        quantity: z.number().min(1, "Quantity must be at least 1").max(99),
      })
    )
    .min(1, "At least one item is required"),
  businessId: z.string().uuid("Invalid business ID"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = createOrderSchema.parse(body);

    // Process validated data...
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.errors },
        { status: 400 }
      );
    }
    // Handle other errors...
  }
}
```

#### **2. SQL Injection Prevention**

```typescript
// ✅ Good: Prisma automatically prevents SQL injection
const getOrdersByBusiness = async (businessId: string, status?: string) => {
  return await prismadb.order.findMany({
    where: {
      businessId,
      ...(status && { status: status as OrderStatus }),
    },
    include: {
      orderItems: {
        include: {
          menu: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

// ❌ Bad: Never use string concatenation for SQL
// const query = `SELECT * FROM orders WHERE business_id = '${businessId}'`;
```

---

## 🧪 Testing Strategy

### **Testing Pyramid**

#### **1. Unit Tests**

```typescript
// ✅ Good: Component unit testing
import { render, screen, fireEvent } from "@testing-library/react";
import { Button } from "./Button";

describe("Button Component", () => {
  it("renders with correct text", () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText("Click me")).toBeInTheDocument();
  });

  it("calls onClick when clicked", () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click me</Button>);

    fireEvent.click(screen.getByText("Click me"));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("shows loading state", () => {
    render(<Button loading>Submit</Button>);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });
});
```

#### **2. Integration Tests**

```typescript
// ✅ Good: API endpoint testing
import { createMocks } from "node-mocks-http";
import { POST } from "@/app/api/orders/route";

describe("/api/orders", () => {
  it("creates order successfully", async () => {
    const { req, res } = createMocks({
      method: "POST",
      body: {
        customerName: "John Doe",
        customerEmail: "john@example.com",
        items: [{ menuId: "uuid", quantity: 2 }],
        businessId: "business-uuid",
      },
    });

    await POST(req, res);

    expect(res._getStatusCode()).toBe(201);
    const data = JSON.parse(res._getData());
    expect(data.order).toBeDefined();
  });

  it("returns 400 for invalid data", async () => {
    const { req, res } = createMocks({
      method: "POST",
      body: { invalid: "data" },
    });

    await POST(req, res);

    expect(res._getStatusCode()).toBe(400);
  });
});
```

### **Testing Best Practices**

#### **1. Test Data Management**

```typescript
// ✅ Good: Factory functions for test data
export const createMockOrder = (overrides: Partial<Order> = {}): Order => ({
  id: "order-uuid",
  orderNumber: "ORD-001",
  status: "PENDING",
  customerName: "John Doe",
  customerEmail: "john@example.com",
  total: 25.99,
  businessId: "business-uuid",
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

// Usage in tests
const mockOrder = createMockOrder({
  status: "COMPLETED",
  total: 50.0,
});
```

#### **2. Mocking External Dependencies**

```typescript
// ✅ Good: Mocking Prisma client
jest.mock("@/lib/prismadb", () => ({
  __esModule: true,
  default: {
    order: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    business: {
      findFirst: jest.fn(),
    },
  },
}));

// In test setup
beforeEach(() => {
  jest.clearAllMocks();
});
```

---

## ⚡ Performance Optimization

### **Next.js Optimizations**

#### **1. Image Optimization**

```typescript
// ✅ Good: Next.js Image component usage
import Image from "next/image";

const MenuItem = ({ item }: { item: Menu }) => (
  <div className="relative">
    <Image
      src={item.image || "/placeholder.jpg"}
      alt={item.title}
      width={300}
      height={200}
      className="rounded-lg object-cover"
      priority={item.featured} // LCP optimization
      placeholder="blur"
      blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxAAPwCdABmX/9k="
    />
  </div>
);
```

#### **2. Code Splitting**

```typescript
// ✅ Good: Dynamic imports for code splitting
import dynamic from "next/dynamic";

const ChartComponent = dynamic(() => import("./ChartComponent"), {
  loading: () => <ChartSkeleton />,
  ssr: false, // Disable SSR for chart components
});

const AnalyticsPage = () => (
  <div>
    <h1>Analytics Dashboard</h1>
    <Suspense fallback={<ChartSkeleton />}>
      <ChartComponent />
    </Suspense>
  </div>
);
```

### **Database Performance**

#### **1. Query Optimization**

```typescript
// ✅ Good: Efficient database queries
const getBusinessWithStats = async (businessId: string) => {
  return await prismadb.business.findFirst({
    where: { id: businessId },
    include: {
      _count: {
        select: {
          orders: true,
          menues: true,
          categories: true,
        },
      },
      orders: {
        take: 5, // Limit recent orders
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          total: true,
          status: true,
          createdAt: true,
        },
      },
    },
  });
};
```

#### **2. Connection Pooling**

```typescript
// ✅ Good: Optimized Prisma client configuration
const prismadb =
  globalThis.prisma ||
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    // Connection pooling for production
    ...(process.env.NODE_ENV === "production" && {
      connectionLimit: 10,
      acquireTimeout: 60000,
      timeout: 60000,
    }),
  });
```

---

## 🚀 Deployment & DevOps

### **Vercel Deployment**

#### **1. Environment Configuration**

```bash
# Production environment variables
DATABASE_URL="postgresql://user:pass@host:port/db"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_live_..."
CLERK_SECRET_KEY="sk_live_..."
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="https://your-domain.vercel.app"
```

#### **2. Build Configuration**

```json
// vercel.json
{
  "buildCommand": "prisma generate && next build",
  "installCommand": "yarn install",
  "framework": "nextjs",
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "env": {
    "PRISMA_GENERATE_DATAPROXY": "true"
  }
}
```

### **CI/CD Pipeline**

#### **1. GitHub Actions**

```yaml
# .github/workflows/deploy.yml
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"
          cache: "yarn"

      - name: Install dependencies
        run: yarn install --frozen-lockfile

      - name: Run tests
        run: yarn test

      - name: Build application
        run: yarn build

      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: "--prod"
```

#### **2. Pre-deployment Checks**

```bash
#!/bin/bash
# scripts/pre-deploy.sh

echo "🔍 Running pre-deployment checks..."

# Type checking
echo "📝 Checking TypeScript..."
yarn tsc --noEmit

# Linting
echo "🧹 Running ESLint..."
yarn lint

# Tests
echo "🧪 Running tests..."
yarn test

# Build check
echo "🏗️ Building application..."
yarn build

echo "✅ All checks passed! Ready for deployment."
```

---

## 🐛 Troubleshooting

### **Common Issues & Solutions**

#### **1. Prisma Connection Issues**

```bash
# Problem: Database connection failed
# Solution: Check environment variables and database status

# Verify DATABASE_URL format
echo $DATABASE_URL

# Test database connection
yarn prisma db pull

# Reset Prisma client
yarn prisma generate
rm -rf node_modules/.prisma
yarn install
```

#### **2. Build Failures**

```bash
# Problem: Build fails with TypeScript errors
# Solution: Fix type issues and regenerate Prisma client

# Check TypeScript errors
yarn tsc --noEmit

# Regenerate Prisma client
yarn prisma generate

# Clear Next.js cache
rm -rf .next
yarn build
```

#### **3. Runtime Errors**

```bash
# Problem: API routes return 500 errors
# Solution: Check server logs and database connectivity

# Check Vercel function logs
vercel logs your-project-name

# Verify environment variables
vercel env ls

# Test database connection
yarn prisma db push
```

### **Debugging Tools**

#### **1. Development Tools**

```typescript
// ✅ Good: Development-only debugging
if (process.env.NODE_ENV === "development") {
  console.log("Debug info:", { businessId, userId, requestData });
}

// Use React DevTools for component debugging
// Use Prisma Studio for database inspection
// Use Network tab for API debugging
```

#### **2. Error Boundaries**

```typescript
// ✅ Good: React error boundaries
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
    // Send to error reporting service
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}
```

---

## 🤝 Contributing Guidelines

### **Development Workflow**

#### **1. Branch Naming Convention**

```bash
# Feature branches
git checkout -b feature/user-authentication
git checkout -b feature/order-tracking
git checkout -b feature/analytics-dashboard

# Bug fix branches
git checkout -b fix/database-connection-issue
git checkout -b fix/type-error-in-api-route

# Hotfix branches
git checkout -b hotfix/critical-security-patch
```

#### **2. Commit Message Format**

```bash
# Conventional commits format
feat: add real-time order notifications
fix: resolve database connection timeout
docs: update API documentation
style: improve button component styling
refactor: restructure authentication middleware
test: add unit tests for order service
chore: update dependencies
```

#### **3. Pull Request Process**

1. **Create Feature Branch**: `git checkout -b feature/amazing-feature`
2. **Make Changes**: Implement feature with tests
3. **Run Checks**: `yarn lint && yarn test && yarn build`
4. **Commit Changes**: Use conventional commit format
5. **Push Branch**: `git push origin feature/amazing-feature`
6. **Create PR**: Include description, screenshots, and test results
7. **Code Review**: Address feedback and make improvements
8. **Merge**: Squash and merge to main branch

### **Code Review Checklist**

#### **1. Functionality**

- [ ] Feature works as expected
- [ ] Edge cases are handled
- [ ] Error handling is implemented
- [ ] User experience is smooth

#### **2. Code Quality**

- [ ] TypeScript types are correct
- [ ] No `any` types used
- [ ] Functions are pure when possible
- [ ] Naming conventions followed
- [ ] Code is self-documenting

#### **3. Performance**

- [ ] No unnecessary re-renders
- [ ] Database queries are optimized
- [ ] Images are properly optimized
- [ ] Bundle size is reasonable

#### **4. Security**

- [ ] Input validation implemented
- [ ] Authentication checks in place
- [ ] No sensitive data exposed
- [ ] SQL injection prevented

#### **5. Testing**

- [ ] Unit tests written
- [ ] Integration tests added
- [ ] Test coverage adequate
- [ ] Tests are meaningful

---

## 🎯 Next Steps for New Developers

### **Week 1: Environment & Basics**

- [ ] Set up development environment
- [ ] Run the application locally
- [ ] Read through the codebase
- [ ] Understand the project structure
- [ ] Set up your IDE with recommended extensions

### **Week 2: Core Concepts**

- [ ] Study the database schema
- [ ] Understand the authentication flow
- [ ] Learn the component architecture
- [ ] Review API route patterns
- [ ] Practice with small bug fixes

### **Week 3: Feature Development**

- [ ] Pick a small feature to implement
- [ ] Write tests for your feature
- [ ] Submit your first pull request
- [ ] Participate in code reviews
- [ ] Learn from feedback

### **Week 4: Deep Dive**

- [ ] Contribute to larger features
- [ ] Optimize existing code
- [ ] Add comprehensive tests
- [ ] Document your contributions
- [ ] Mentor other team members

---

## 📚 Additional Resources

### **Documentation**

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

### **Learning Paths**

- [Modern React Patterns](https://reactpatterns.com/)
- [TypeScript Best Practices](https://github.com/typescript-eslint/typescript-eslint)
- [Database Design Principles](https://www.postgresql.org/docs/)
- [API Design Guidelines](https://restfulapi.net/)

### **Community & Support**

- [GitHub Issues](https://github.com/your-username/restura/issues)
- [Discord Community](https://discord.gg/restura)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/restura)
- [Team Slack](https://restura-team.slack.com/)

---

## 🌟 Welcome to the Team!

**Congratulations on joining the Restura development team!** 🎉

You're now part of an exciting journey to revolutionize restaurant technology. This guide should help you get started, but remember:

- **Ask Questions**: No question is too small or too basic
- **Share Knowledge**: Help others learn from your experiences
- **Think Big**: We're building the future of restaurant management
- **Have Fun**: Enjoy the process of creating amazing software

**Happy coding!** 🚀

---

_This guide is a living document. Please contribute improvements and updates as you learn and grow with the project._
