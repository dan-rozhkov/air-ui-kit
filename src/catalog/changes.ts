import { type ChangedFile, type DiffHunk, diffStats, fileDiff } from "@/ui/diff";

// A sample agent change in shop-api: fixing how discounts round. Whole files,
// before and after, so the viewer has unchanged runs to fold.

const discountBefore = `package shop.cart

import java.math.BigDecimal

/**
 * A percentage off the price of a cart line.
 * Created by the promo service and applied at checkout.
 */
data class Discount(val percent: Int) {
    init {
        require(percent in 0..100) { "Percent must be 0..100" }
    }

    val isNone: Boolean
        get() = percent == 0

    fun apply(price: BigDecimal): BigDecimal {
        val cut = price * BigDecimal(percent) / BigDecimal(100)
        return price - cut
    }

    fun label(): String =
        "-$percent%"

    fun combine(other: Discount): Discount {
        val total = percent + other.percent
        return Discount(total.coerceAtMost(100))
    }

    override fun toString(): String = label()

    fun isBetterThan(other: Discount): Boolean =
        percent > other.percent

    fun describe(): String = when {
        percent == 0 -> "No discount"
        percent >= 50 -> "Half price or more"
        else -> "$percent% off"
    }

    // TODO: rounding
    companion object {
        val NONE = Discount(0)
    }
}
`;

const discountAfter = `package shop.cart

import java.math.BigDecimal
import java.math.RoundingMode

/**
 * A percentage off the price of a cart line.
 * Created by the promo service and applied at checkout.
 */
data class Discount(val percent: Int) {
    init {
        require(percent in 0..100) { "Percent must be 0..100" }
    }

    val isNone: Boolean
        get() = percent == 0

    fun apply(price: BigDecimal): BigDecimal {
        val cut = price
            .multiply(BigDecimal(percent))
            .divide(BigDecimal(100), 2, RoundingMode.HALF_UP)
        return (price - cut).setScale(2, RoundingMode.HALF_UP)
    }

    fun label(): String =
        if (percent == 0) "" else "-$percent%"

    fun combine(other: Discount): Discount {
        val total = percent + other.percent
        return Discount(total.coerceAtMost(100))
    }

    override fun toString(): String = label()

    fun isBetterThan(other: Discount): Boolean =
        percent > other.percent

    fun describe(): String = when {
        percent == 0 -> "No discount"
        percent >= 50 -> "Half price or more"
        else -> "$percent% off"
    }

    // Rounds half up to cents, like the checkout service.
    companion object {
        val NONE = Discount(percent = 0)
    }
}
`;

const discountTest = `package shop.cart

import java.math.BigDecimal
import kotlin.test.Test
import kotlin.test.assertEquals

class DiscountTest {
    @Test
    fun \`rounds half up to cents\`() {
        val price = BigDecimal("99.99")
        assertEquals(BigDecimal("89.99"), Discount(10).apply(price))
        assertEquals(BigDecimal("10.05"), Discount(33).apply(BigDecimal("15.00")))
    }

    @Test
    fun \`no discount has no label\`() {
        assertEquals("", Discount.NONE.label())
    }
}
`;

const totalsBefore = `package shop.cart

import java.math.BigDecimal

/** What the cart page and the checkout show under the line items. */
data class CartTotals(
    val subtotal: BigDecimal,
    val discount: BigDecimal,
    val shipping: BigDecimal,
) {
    val total: BigDecimal
        get() = subtotal - discount + shipping

    companion object {
        val EMPTY = CartTotals(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO)
    }
}

fun totalsOf(lines: List<CartLine>, shipping: BigDecimal): CartTotals {
    if (lines.isEmpty()) return CartTotals.EMPTY
    val subtotal = lines.sumOf { it.price * BigDecimal(it.quantity) }
    var discount = BigDecimal.ZERO
    for (line in lines) {
        val off = line.price * BigDecimal(line.discount.percent) / BigDecimal(100)
        discount += off * BigDecimal(line.quantity)
    }
    return CartTotals(subtotal, discount, shipping)
}
`;

const totalsAfter = `package shop.cart

import java.math.BigDecimal

/** What the cart page and the checkout show under the line items. */
data class CartTotals(
    val subtotal: BigDecimal,
    val discount: BigDecimal,
    val shipping: BigDecimal,
) {
    val total: BigDecimal
        get() = subtotal - discount + shipping

    companion object {
        val EMPTY = CartTotals(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO)
    }
}

fun totalsOf(lines: List<CartLine>, shipping: BigDecimal): CartTotals {
    if (lines.isEmpty()) return CartTotals.EMPTY
    val subtotal = lines.sumOf { it.price * BigDecimal(it.quantity) }
    // Each line rounds on its own, the same way the receipt prints it.
    val discount = lines.sumOf { line ->
        (line.price - line.discount.apply(line.price)) * BigDecimal(line.quantity)
    }
    return CartTotals(subtotal, discount, shipping)
}
`;

const gradleBefore = `plugins {
    kotlin("jvm") version "2.1.20"
    id("io.ktor.plugin") version "3.1.2"
    application
}

group = "shop"
version = "0.14.0"

application {
    mainClass.set("shop.ApplicationKt")
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("io.ktor:ktor-server-core:3.1.2")
    implementation("io.ktor:ktor-server-netty:3.1.2")
    implementation("ch.qos.logback:logback-classic:1.5.18")
    testImplementation(kotlin("test"))
}

tasks.test {
    useJUnitPlatform()
}

kotlin {
    jvmToolchain(21)
}
`;

const gradleAfter = gradleBefore.replace(
  `testImplementation(kotlin("test"))`,
  `testImplementation(kotlin("test-junit5"))`,
);

const confBefore = `ktor {
    deployment {
        port = 8080
        port = \${?PORT}
    }
    application {
        modules = [ shop.ApplicationKt.module ]
    }
}

checkout {
    currency = "EUR"
    rounding = "HALF_EVEN"
    max-discount-percent = 90
}

promo {
    service-url = "http://promo.internal:8081"
    timeout-ms = 800
}
`;

const confAfter = confBefore
  .replace(`rounding = "HALF_EVEN"`, `rounding = "HALF_UP"`)
  .replace(`timeout-ms = 800`, `timeout-ms = 800\n    retries = 2`);

export const diffs: Record<string, DiffHunk[]> = {
  "src/main/kotlin/shop/cart/Discount.kt": fileDiff(discountBefore, discountAfter),
  "src/main/kotlin/shop/cart/CartTotals.kt": fileDiff(totalsBefore, totalsAfter),
  "src/main/resources/application.conf": fileDiff(confBefore, confAfter),
  "src/test/kotlin/shop/cart/DiscountTest.kt": fileDiff("", discountTest),
  "build.gradle.kts": fileDiff(gradleBefore, gradleAfter),
};

// Counts come from the diffs, so the list and the viewer always agree.
const files: Omit<ChangedFile, "added" | "removed">[] = [
  { path: "src/main/kotlin/shop/cart/Discount.kt", status: "modified", comments: 1 },
  { path: "src/main/kotlin/shop/cart/CartTotals.kt", status: "modified" },
  { path: "src/main/resources/application.conf", status: "modified" },
  { path: "src/test/kotlin/shop/cart/DiscountTest.kt", status: "added" },
  { path: "build.gradle.kts", status: "modified" },
];

export const changedFiles: ChangedFile[] = files.map((f) => ({
  ...f,
  ...diffStats(diffs[f.path] ?? []),
}));
