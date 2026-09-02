<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { queryPersonnel } from '../api'

// 人员选择对话框，对应小程序 SelectPersonnel 页面（支持单选/多选）

export interface Personnel {
  userId: number
  userName: string
  [key: string]: unknown
}

const props = defineProps<{
  modelValue: boolean
  multiSelect?: boolean
  selectedIds?: number[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'confirm', users: Personnel[]): void
}>()

const userList = ref<Personnel[]>([])
const filteredList = ref<Personnel[]>([])
const searchKeyword = ref('')
const selectedUsers = ref<Personnel[]>([])
const isLoading = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const filterUsers = (users: Personnel[], keyword: string): Personnel[] => {
  if (!keyword) return users.slice(0, 15)
  return users.filter((user) => user.userName && user.userName.includes(keyword))
}

const isSelected = (userId: number): boolean =>
  selectedUsers.value.some((user) => user.userId === userId)

const loadUsers = async (): Promise<void> => {
  isLoading.value = true
  try {
    userList.value = (await queryPersonnel()) as Personnel[]
    // 数据加载完成后再回填已选人员（对应小程序先加载列表再解析 selectedIds）
    selectedUsers.value = props.selectedIds
      ? userList.value
          .filter((user) => props.selectedIds?.includes(user.userId))
          .map((user) => ({ userId: user.userId, userName: user.userName }))
      : []
    filteredList.value = filterUsers(userList.value, searchKeyword.value)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '数据加载失败')
  } finally {
    isLoading.value = false
  }
}

// 打开时重新加载数据
watch(visible, (value) => {
  if (value) {
    searchKeyword.value = ''
    loadUsers()
  }
})

const onSearchInput = (keyword: string): void => {
  searchKeyword.value = keyword
  filteredList.value = filterUsers(userList.value, keyword)
}

const selectUser = (user: Personnel): void => {
  if (props.multiSelect) {
    const index = selectedUsers.value.findIndex((u) => u.userId === user.userId)
    if (index > -1) {
      selectedUsers.value.splice(index, 1)
    } else {
      selectedUsers.value.push(user)
    }
  } else {
    visible.value = false
    emit('confirm', [user])
  }
}

const confirmSelection = (): void => {
  if (selectedUsers.value.length === 0) {
    ElMessage.warning('请至少选择一位责任人')
    return
  }
  visible.value = false
  emit('confirm', selectedUsers.value)
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="multiSelect ? '选择责任人（多选）' : '选择责任人'"
    width="480px"
  >
    <el-input
      v-model="searchKeyword"
      placeholder="搜索姓名"
      clearable
      class="picker-search"
      @input="onSearchInput"
    />
    <el-checkbox-group v-if="multiSelect" v-model="selectedUsers" class="picker-list">
      <el-checkbox
        v-for="user in filteredList"
        :key="user.userId"
        :value="user"
        class="picker-item"
      >
        {{ user.userName }}
      </el-checkbox>
    </el-checkbox-group>
    <ul v-else class="picker-list picker-single-list">
      <li
        v-for="user in filteredList"
        :key="user.userId"
        class="picker-single-item"
        :class="{ selected: isSelected(user.userId) }"
        @click="selectUser(user)"
      >
        {{ user.userName }}
      </li>
    </ul>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button v-if="multiSelect" type="primary" :loading="isLoading" @click="confirmSelection">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.picker-search {
  margin-bottom: 12px;
}

.picker-list {
  max-height: 360px;
  overflow-y: auto;
}

.picker-item {
  display: flex;
  width: 100%;
  padding: 6px 0;
}

.picker-single-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.picker-single-item {
  padding: 10px 12px;
  cursor: pointer;
  border-radius: 4px;
}

.picker-single-item:hover {
  background: #f5f7fa;
}

.picker-single-item.selected {
  background: #ecf5ff;
  color: #409eff;
}
</style>
