package com.shark.app.feature.home.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.shark.app.data.repository.AppRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class HomeViewModel(private val repository: AppRepository) : ViewModel() {
    private val mutableUiState = MutableStateFlow(HomeUiState())
    val uiState = mutableUiState.asStateFlow()

    init {
        viewModelScope.launch {
            runCatching { repository.loadProducts() }
                .onSuccess { mutableUiState.value = HomeUiState(isLoading = false, products = it) }
                .onFailure { mutableUiState.value = HomeUiState(isLoading = false, error = it.message) }
        }
    }

    fun addToCart(productId: Int) {
        mutableUiState.update { current ->
            current.copy(cart = current.cart + (productId to ((current.cart[productId] ?: 0) + 1)))
        }
    }

    class Factory(private val repository: AppRepository) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            require(modelClass.isAssignableFrom(HomeViewModel::class.java))
            return HomeViewModel(repository) as T
        }
    }
}
