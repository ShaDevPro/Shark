package com.shark.app.feature.home.ui

import com.shark.app.data.model.ShopProduct

data class HomeUiState(
    val isLoading: Boolean = true,
    val products: List<ShopProduct> = emptyList(),
    val cart: Map<Int, Int> = emptyMap(),
    val error: String? = null,
) {
    val cartCount: Int get() = cart.values.sum()
    val cartTotalCents: Long get() = products.sumOf { product -> product.priceCents * (cart[product.id] ?: 0) }
}
