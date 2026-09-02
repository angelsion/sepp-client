<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { queryCms, queryPersonnel, statusUpdateCms } from '../api'
import { useUserStore } from '../stores/user'

// 任务列表页，对应小程序 pages/task

// 任务行（后端返回字段未知，除常用字段外按索引签名兜底）
interface TaskRow {
  id: number | string
  reqId?: number | string
  summary?: string
  status?: number | string
  statusName?: string
  manpower?: number | string
  responserName?: string
  planBegin?: string
  planTo?: string
  btnText?: string
  [key: string]: unknown
}

const userStore = useUserStore()

const taskList = ref<TaskRow[]>([])
const page = reactive({ pageNum: 1, pageSize: 10, total: 0 })
const isLoading = ref(false)

// 责任人联想搜索（与需求页一致：人员列表一次加载后本地过滤）
interface PersonnelOption {
  userId: number
  userName: string
}
const personnelOptions = ref<PersonnelOption[]>([])
const filteredOptions = ref<PersonnelOption[]>([])
const personnelLoading = ref(false)
const selectedId = ref<number | undefined>(undefined)

const getBtnText = (status: number | string): string => {
  const map: Record<string, string> = {
    '1': '开始研发',
    '2': '研发完成',
    '3': '冒烟完成'
  }
  return map[String(status)] || '未知'
}

// 每页条数变化：重置到第一页重新查询
const onSizeChange = (size: number): void => {
  page.pageSize = size
  page.pageNum = 1
  searchData()
}

const searchData = async (): Promise<void> => {
  const userInfo = userStore.userInfo!
  const params: Record<string, unknown> = {
    status: '1,2,3,4,7',
    pageNum: page.pageNum,
    pageSize: page.pageSize,
    responser: selectedId.value || userInfo.userId,
    userId: userInfo.userId,
    productId: 15
  }

  isLoading.value = true
  try {
    const res = await queryCms(params)
    taskList.value = res.list.map((item) => ({
      ...(item as TaskRow),
      btnText: getBtnText(item.status as number | string)
    }))
    page.total = res.total
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '数据加载失败')
  } finally {
    isLoading.value = false
  }
}

const onRefresh = (): void => {
  page.pageNum = 1
  searchData()
}

// 状态流转（对应小程序 onStart）
const onStart = async (row: TaskRow): Promise<void> => {
  try {
    const res = await statusUpdateCms(row.id, Number(row.status) + 1)
    if (res.code === 200) {
      onRefresh()
    } else {
      ElMessage.error(res.msg || '操作失败')
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '操作失败')
  }
}

// 加载人员列表（打开下拉/首次输入时触发，全量缓存后本地联想）
const loadPersonnel = async (): Promise<void> => {
  if (personnelOptions.value.length > 0) return
  personnelLoading.value = true
  try {
    const list = (await queryPersonnel()).map((u) => ({
      userId: u.userId as number,
      userName: String(u.userName || '')
    }))
    personnelOptions.value = list
    filteredOptions.value = list.slice(0, 50)
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '人员加载失败')
  } finally {
    personnelLoading.value = false
  }
}

// 输入联想过滤（保证已选项始终可见）
const searchUsers = async (keyword: string): Promise<void> => {
  await loadPersonnel()
  const list = keyword
    ? personnelOptions.value.filter((u) => u.userName && u.userName.includes(keyword))
    : personnelOptions.value
  const items = list.slice(0, 50)
  const selected = personnelOptions.value.find((u) => u.userId === selectedId.value)
  if (selected && !items.some((u) => u.userId === selected.userId)) {
    items.unshift(selected)
  }
  filteredOptions.value = items
}

// 选中变化后自动应用筛选
const onValueChange = (): void => {
  onRefresh()
}

const onResetFilters = (): void => {
  selectedId.value = undefined
  onRefresh()
}

onMounted(() => {
  searchData()
})
</script>

<template>
  <div class="task-page">
    <el-card shadow="never" class="filter-card">
      <el-form inline>
        <el-form-item label="责任人">
          <el-select
            v-model="selectedId"
            filterable
            remote
            clearable
            :remote-method="searchUsers"
            :loading="personnelLoading"
            placeholder="输入姓名搜索责任人"
            style="width: 240px"
            @focus="loadPersonnel"
            @change="onValueChange"
          >
            <el-option
              v-for="user in filteredOptions"
              :key="user.userId"
              :label="user.userName"
              :value="user.userId"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button
            v-if="selectedId !== undefined"
            size="small"
            text
            type="primary"
            @click="onResetFilters"
          >
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table
        v-loading="isLoading"
        :data="taskList"
        :empty-text="'暂无任务数据'"
        max-height="100%"
      >
        <el-table-column prop="id" label="任务ID" width="100">
          <template #default="{ row }">#{{ row.id }}</template>
        </el-table-column>
        <el-table-column prop="reqId" label="需求ID" width="100">
          <template #default="{ row }">#{{ row.reqId }}</template>
        </el-table-column>
        <el-table-column prop="summary" label="摘要" min-width="240" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">{{ row.statusName }}</template>
        </el-table-column>
        <el-table-column label="人力" width="90">
          <template #default="{ row }">{{ row.manpower }}天</template>
        </el-table-column>
        <el-table-column label="负责人" width="110">
          <template #default="{ row }">{{ row.responserName || '未分配' }}</template>
        </el-table-column>
        <el-table-column label="计划时间" width="200">
          <template #default="{ row }">{{ row.planBegin }} - {{ row.planTo }}</template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.btnText !== '未知'"
              size="small"
              link
              type="primary"
              @click="onStart(row)"
            >
              {{ row.btnText }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:page-size="page.pageSize"
        v-model:current-page="page.pageNum"
        class="table-pagination"
        layout="total, sizes, prev, pager, next"
        :total="page.total"
        :page-sizes="[10, 20, 50, 100]"
        @size-change="onSizeChange"
        @current-change="searchData"
      />
    </el-card>
  </div>
</template>

<style scoped>
.task-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.filter-card {
  flex-shrink: 0;
  margin-bottom: 12px;
}

.filter-card :deep(.el-card__body) {
  padding-bottom: 0;
}

.table-pagination {
  flex-shrink: 0;
  margin-top: 12px;
  justify-content: flex-end;
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.table-card :deep(.el-card__body) {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.table-card :deep(.el-table) {
  flex: 1;
  min-height: 0;
}
</style>
