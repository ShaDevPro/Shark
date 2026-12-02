package com.shark.app.feature.home.ui

import com.shark.app.data.model.BudgetMovement

data class HomeUiState(
    val isLoading: Boolean = true,
    val movements: List<BudgetMovement> = emptyList(),
    val monthlyLimitCents: Long = 250000,
    val error: String? = null,
) {
    val spendingCents: Long get() = movements.filterNot(BudgetMovement::isIncome).sumOf(BudgetMovement::amountCents)
    val incomeCents: Long get() = movements.filter(BudgetMovement::isIncome).sumOf(BudgetMovement::amountCents)
    val availableCents: Long get() = monthlyLimitCents - spendingCents
}
