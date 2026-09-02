<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defectStatusUpdate, queryDefect, queryPersonnel } from '../api'
import { formatDate } from '../utils/date'
import { useUserStore } from '../stores/user'

// 缺陷列表页，对应小程序 pages/bug

// 缺陷行（后端返回字段未知，除常用字段外按索引签名兜底）
interface BugRow {
  id: number | string
  summary?: string
  status?: number | string
  priority?: number | string
  detail?: string
  foundTime?: string
  updateTime?: string
  responserName?: string
  submitterName?: string
  fixCost?: number | string
  responser?: number | string
  [key: string]: unknown
}

const userStore = useUserStore()

const bugList = ref<BugRow[]>([])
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
const selectedIds = ref<number[]>([])

// 详情弹窗
const detailVisible = ref(false)
const currentBugDetail = ref('')

const getStatusText = (status: number | string): string => {
  const map: Record<string, string> = {
    '1': '新建',
    '2': '处理中',
    '3': '已解决',
    '4': '已修复',
    '5': '已关闭',
    '6': '重新打开'
  }
  return map[String(status)] || '未知'
}

const getPriorityText = (priority: number | string): string => {
  const map: Record<string, string> = {
    '1': '高',
    '2': '中',
    '3': '低'
  }
  return map[String(priority)] || '普通'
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
    status: '1,2,3',
    pageNum: page.pageNum,
    pageSize: page.pageSize,
    fuzzyResponser: selectedIds.value.length > 0 ? selectedIds.value.join(',') : userInfo.userId,
    userId: userInfo.userId,
    productId: 15
  }

  isLoading.value = true
  try {
    const res = await queryDefect(params)
    bugList.value = res.list as BugRow[]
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

const getDetail = (row: BugRow): void => {
  currentBugDetail.value = row.detail || ''
  detailVisible.value = true
}

// 标记修复（对应小程序 onBugFix）
const onBugFix = async (row: BugRow): Promise<void> => {
  const userInfo = userStore.userInfo!
  const params: Record<string, unknown> = {
    id: row.id,
    cardId: row.cardId,
    closedTime: row.closedTime,
    deployCost: row.deployCost,
    deployedTime: row.deployedTime,
    refuseDetail: row.refuseDetail,
    refuseReason: row.refuseReason,
    releaseTime: row.releaseTime,
    verifyCost: row.verifyCost,
    detail:
      `### ${formatDate(new Date())}，由 ${userInfo.userName} 操作：\n\t\t已修复\n` + row.detail,
    fixCost: row.fixCost,
    fixedTime: formatDate(new Date()),
    responseCost: row.responseCost,
    responseTime: row.responseTime,
    responser: row.responser ?? userInfo.userId,
    status: 4
  }
  try {
    const res = await defectStatusUpdate(params)
    if (res.code === 200) {
      ElMessage.success('已标记修复')
      onRefresh()
    } else {
      ElMessage.error(res.message || res.msg || '操作失败')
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
  const selected = personnelOptions.value.filter((u) => selectedIds.value.includes(u.userId))
  for (const s of selected) {
    if (!items.some((u) => u.userId === s.userId)) {
      items.unshift(s)
    }
  }
  filteredOptions.value = items
}

// 选中变化后自动应用筛选
const onValueChange = (): void => {
  onRefresh()
}

const resetResponsers = (): void => {
  selectedIds.value = []
  onRefresh()
}

onMounted(() => {
  searchData()
})
</script>

<template>
  <div class="bug-page">
    <el-card shadow="never" class="filter-card">
      <el-form inline>
        <el-form-item label="责任人">
          <el-select
            v-model="selectedIds"
            multiple
            filterable
            remote
            clearable
            :remote-method="searchUsers"
            :loading="personnelLoading"
            placeholder="输入姓名搜索责任人（可多选）"
            style="width: 320px"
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
            v-if="selectedIds.length > 0"
            size="small"
            text
            type="primary"
            @click="resetResponsers"
          >
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table
        v-loading="isLoading"
        :data="bugList"
        :empty-text="'恭喜你今天没有 BUG'"
        max-height="100%"
      >
        <el-table-column prop="id" label="ID" width="90" />
        <el-table-column prop="summary" label="标题" min-width="240" show-overflow-tooltip />
        <el-table-column label="优先级" width="90">
          <template #default="{ row }">
            <el-tag
              :type="
                String(row.priority) === '1'
                  ? 'danger'
                  : String(row.priority) === '2'
                    ? 'warning'
                    : 'info'
              "
              size="small"
            >
              {{ getPriorityText(row.priority) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">{{ getStatusText(row.status) }}</template>
        </el-table-column>
        <el-table-column prop="foundTime" label="发现时间" width="170" />
        <el-table-column label="负责人" width="110">
          <template #default="{ row }">{{ row.responserName || '未分配' }}</template>
        </el-table-column>
        <el-table-column label="修复成本" width="100">
          <template #default="{ row }">{{ row.fixCost || '未评估' }}h</template>
        </el-table-column>
        <el-table-column prop="submitterName" label="提交人" width="110" />
        <el-table-column label="更新时间" width="170">
          <template #default="{ row }">{{ row.updateTime || row.foundTime }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button size="small" link type="primary" @click="getDetail(row)">详情</el-button>
            <el-button size="small" link type="success" @click="onBugFix(row)">标记修复</el-button>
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

    <!-- Bug 详情弹窗 -->
    <el-dialog v-model="detailVisible" title="Bug 详情" width="640px">
      <pre class="bug-detail">{{ currentBugDetail }}</pre>
    </el-dialog>
  </div>
</template>

<style scoped>
.bug-page {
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

.bug-detail {
  white-space: pre-wrap;
  word-break: break-all;
  font-family: inherit;
  margin: 0;
  max-height: 420px;
  overflow-y: auto;
}
</style>
