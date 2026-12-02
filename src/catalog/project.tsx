import { BranchIcon, FileIcon, FolderIcon, SparkleIcon } from "@/ui/icons";
import type { TreeNode } from "@/ui/tree";

// Sample data for the catalog: a Kotlin shop backend and the agent sessions on it.
const file = (path: string): TreeNode => ({
  value: path,
  label: path.split("/").pop() ?? path,
  icon: <FileIcon />,
});
const folder = (path: string, children: TreeNode[]): TreeNode => ({
  value: path,
  label: path.split("/").pop() ?? path,
  icon: <FolderIcon />,
  children,
});

export const projectFiles: TreeNode[] = [
  folder("src", [
    folder("src/cart", [
      file("src/cart/CartController.kt"),
      file("src/cart/CartService.kt"),
      file("src/cart/Discount.kt"),
    ]),
    folder("src/orders", [file("src/orders/OrderController.kt"), file("src/orders/Order.kt")]),
    file("src/Application.kt"),
  ]),
  folder("test", [file("test/CartControllerTest.kt")]),
  file("build.gradle.kts"),
  file("README.md"),
];

export const sessions: TreeNode[] = [
  {
    value: "shop-api",
    label: "shop-api",
    icon: <FolderIcon />,
    children: [
      {
        value: "s-discount",
        label: "Fix discount rounding",
        icon: <SparkleIcon />,
        hint: "fix/discount",
      },
      {
        value: "s-orders",
        label: "Paginate orders",
        icon: <SparkleIcon />,
        hint: "feat/orders-page",
      },
    ],
  },
  {
    value: "web-shop",
    label: "web-shop",
    icon: <FolderIcon />,
    children: [
      { value: "s-cart-ui", label: "Cart badge animation", icon: <SparkleIcon />, hint: "main" },
    ],
  },
  { value: "main", label: "main", icon: <BranchIcon />, hint: "no session" },
];

export const fileSuggestions = [
  {
    value: "src/cart/CartController.kt",
    label: "CartController.kt",
    hint: "src/cart",
    icon: <FileIcon />,
  },
  {
    value: "src/cart/CartService.kt",
    label: "CartService.kt",
    hint: "src/cart",
    icon: <FileIcon />,
  },
  { value: "src/cart/Discount.kt", label: "Discount.kt", hint: "src/cart", icon: <FileIcon /> },
  { value: "src/orders/Order.kt", label: "Order.kt", hint: "src/orders", icon: <FileIcon /> },
  {
    value: "test/CartControllerTest.kt",
    label: "CartControllerTest.kt",
    hint: "test",
    icon: <FileIcon />,
  },
];
