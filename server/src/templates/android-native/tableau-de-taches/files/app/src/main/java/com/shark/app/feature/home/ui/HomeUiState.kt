package com.shark.app.feature.home.ui

import com.shark.app.data.model.TaskItem

data class HomeUiState(
    val isLoading: Boolean = true,
    val tasks: List<TaskItem> = emptyList(),
    val error: String? = null,
) {
    val completedCount: Int get() = tasks.count(TaskItem::isComplete)
}
