package com.shark.app.feature.home.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.shark.app.data.model.TaskItem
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
            runCatching { repository.loadTasks() }
                .onSuccess { mutableUiState.value = HomeUiState(isLoading = false, tasks = it) }
                .onFailure { mutableUiState.value = HomeUiState(isLoading = false, error = it.message) }
        }
    }

    fun toggleTask(task: TaskItem) {
        mutableUiState.update { current ->
            current.copy(tasks = current.tasks.map { if (it.id == task.id) it.copy(isComplete = !it.isComplete) else it })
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
