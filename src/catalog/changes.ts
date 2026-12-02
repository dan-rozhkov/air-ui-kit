import { type ChangedFile, type DiffHunk, diffStats, parseUnifiedDiff } from "@/ui/diff";

// A sample agent change in shop-api: fixing how discounts round.

export const diffs: Record<string, DiffHunk[]> = {
  "src/main/kotlin/shop/cart/Discount.kt": parseUnifiedDiff(`@@ -1,8 +1,9 @@
 package shop.cart
 
 import java.math.BigDecimal
+import java.math.RoundingMode
 
 data class Discount(val percent: Int) {
     init {
         require(percent in 0..100) { "Percent must be 0..100" }
     }
@@ -12,12 +13,16 @@ data class Discount(val percent: Int) {
     fun apply(price: BigDecimal): BigDecimal {
-        val cut = price * BigDecimal(percent) / BigDecimal(100)
-        return price - cut
+        val cut = price
+            .multiply(BigDecimal(percent))
+            .divide(BigDecimal(100), 2, RoundingMode.HALF_UP)
+        return (price - cut).setScale(2, RoundingMode.HALF_UP)
     }
 
     fun label(): String =
-        "-$percent%"
+        if (percent == 0) "" else "-$percent%"
 
-    // TODO: rounding
+    // Rounds half up to cents, like the checkout service.
     companion object {
-        val NONE = Discount(0)
+        val NONE = Discount(percent = 0)
     }
 }
`),
  "src/test/kotlin/shop/cart/DiscountTest.kt": parseUnifiedDiff(`@@ -0,0 +1,14 @@
+package shop.cart
+
+import java.math.BigDecimal
+import kotlin.test.Test
+import kotlin.test.assertEquals
+
+class DiscountTest {
+    @Test
+    fun \`rounds half up to cents\`() {
+        val price = BigDecimal("99.99")
+        assertEquals(BigDecimal("89.99"), Discount(10).apply(price))
+        assertEquals(BigDecimal("10.05"), Discount(33).apply(BigDecimal("15.00")))
+    }
+}
`),
  "build.gradle.kts": parseUnifiedDiff(`@@ -18,7 +18,7 @@ dependencies {
     implementation("io.ktor:ktor-server-core:3.1.2")
     implementation("io.ktor:ktor-server-netty:3.1.2")
-    testImplementation(kotlin("test"))
+    testImplementation(kotlin("test-junit5"))
 }
 
 tasks.test {
`),
};

// Counts come from the diffs, so the list and the viewer always agree.
const files: Omit<ChangedFile, "added" | "removed">[] = [
  { path: "src/main/kotlin/shop/cart/Discount.kt", status: "modified", comments: 1 },
  { path: "src/test/kotlin/shop/cart/DiscountTest.kt", status: "added" },
  { path: "build.gradle.kts", status: "modified" },
];

export const changedFiles: ChangedFile[] = files.map((f) => ({
  ...f,
  ...diffStats(diffs[f.path] ?? []),
}));
