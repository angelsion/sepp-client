<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { queryCms, queryPersonnel, queryReq, rowUpdateReq, updateTask } from '../api'
import { useUserStore } from '../stores/user'
import AddTaskDialog from '../components/AddTaskDialog.vue'

// 需求列表页，对应小程序 pages/home（需求 + 任务数 + 日期编辑 + 详情弹窗）

// 需求行（后端返回字段未知，除常用字段外按索引签名兜底）
interface NeedRow {
  id: number | string
  summary?: string
  statusName?: string
  taskNum?: number
  taskDetail?: CmsTask[]
  deverName?: string
  testerName?: string
  relCode?: string
  sitStartDate?: string
  sitDate?: string
  uatStartDate?: string
  uatDate?: string
  expectDate?: string | null
  actuallyExpectDate?: string
  onlineDate?: unknown
  relId?: unknown
  remark?: unknown
  devResponser?: unknown
  testResponser?: unknown
  [key: string]: unknown
}

// 任务行（详情弹窗用）
interface CmsTask {
  id: number | string
  statusName?: string
  responserName?: string
  planTo?: string
  [key: string]: unknown
}

const userStore = useUserStore()

const needList = ref<NeedRow[]>([])
const page = reactive({ pageNum: 1, pageSize: 10, total: 0 })
const filters = reactive({ product: '', reqId: '', summary: '' })
const isLoading = ref(false)

// 责任人联想搜索（人员列表一次加载后本地过滤）
interface PersonnelOption {
  userId: number
  userName: string
}
const personnelOptions = ref<PersonnelOption[]>([])
const filteredOptions = ref<PersonnelOption[]>([])
const personnelLoading = ref(false)
const selectedResponserId = ref<number | undefined>(undefined)

const addTaskVisible = ref(false)
const currentReqId = ref<number | string>('')

// 详情弹窗
const detailVisible = ref(false)
const currentDetail = ref<CmsTask[]>([])

// 每页条数变化：重置到第一页重新查询
const onSizeChange = (size: number): void => {
  page.pageSize = size
  page.pageNum = 1
  searchData()
}

const searchData = async (): Promise<void> => {
  const userInfo = userStore.userInfo!
  const params: Record<string, unknown> = {
    status: '1,2,3,4,5,7',
    pageNum: page.pageNum,
    pageSize: page.pageSize,
    responserIds: selectedResponserId.value || userInfo.userId,
    userId: userInfo.userId,
    sourceId: filters.reqId,
    summary: filters.summary,
    productId: 15
  }
  if (selectedResponserId.value) params.responserId = selectedResponserId.value
  if (filters.product) params.product = filters.product
  if (filters.reqId) params.reqId = filters.reqId
  if (filters.summary) params.summary = filters.summary

  isLoading.value = true
  try {
    const res = await queryReq(params)
    needList.value = res.list as NeedRow[]
    page.total = res.total
    initNeed(res.list as NeedRow[])
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '数据加载失败')
  } finally {
    isLoading.value = false
  }
}

// 加载每个需求的任务数与任务详情（对应小程序 initNeed）
const initNeed = async (list: NeedRow[]): Promise<void> => {
  const baseIndex = needList.value.length - list.length
  await Promise.all(
    list.map(async (item, index) => {
      try {
        const res = await queryCms({ reqId: item.id, pageNum: 1, pageSize: 5 })
        needList.value[baseIndex + index] = {
          ...needList.value[baseIndex + index],
          taskNum: res.list.length,
          taskDetail: res.list as CmsTask[]
        }
      } catch {
        // 任务数加载失败不影响需求列表展示
      }
    })
  )
}

const onViewDetail = (row: NeedRow): void => {
  if (row.taskDetail && row.taskDetail.length > 0) {
    currentDetail.value = row.taskDetail
    console.log('currentDetail', currentDetail.value)

    detailVisible.value = true
  }
}

const onStart = (row: NeedRow): void => {
  currentReqId.value = row.id
  addTaskVisible.value = true
}

// 筛选
const onApplyFilters = (): void => {
  page.pageNum = 1
  searchData()
}

const onResetFilters = (): void => {
  filters.product = ''
  filters.reqId = ''
  filters.summary = ''
  selectedResponserId.value = undefined
  page.pageNum = 1
  searchData()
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

// 输入联想过滤（与小程序 filterUsers 逻辑一致，保证已选项始终可见）
const searchUsers = async (keyword: string): Promise<void> => {
  await loadPersonnel()
  const list = keyword
    ? personnelOptions.value.filter((u) => u.userName && u.userName.includes(keyword))
    : personnelOptions.value
  const items = list.slice(0, 50)
  const selected = personnelOptions.value.find((u) => u.userId === selectedResponserId.value)
  if (selected && !items.some((u) => u.userId === selected.userId)) {
    items.unshift(selected)
  }
  filteredOptions.value = items
}

// 选中责任人后自动应用筛选
const onResponserChange = (): void => {
  onApplyFilters()
}

// 清空责任人：恢复为当前用户筛选
const onResponserClear = (): void => {
  selectedResponserId.value = undefined
  onApplyFilters()
}

// 日期编辑（对应小程序 onDateChange + saveDateChange）
const saveDateChange = async (row: NeedRow, field: string, value: string): Promise<void> => {
  const params: Record<string, unknown> = {
    id: row.id,
    expectDate: row.expectDate || null,
    devResponser: row.devResponser,
    testResponser: row.testResponser,
    actuallyExpectDate: row.actuallyExpectDate || null,
    sitStartDate: row.sitStartDate,
    sitDate: row.sitDate,
    uatStartDate: row.uatStartDate,
    uatDate: row.uatDate,
    onlineDate: row.onlineDate || null,
    relId: row.relId,
    remark: row.remark,
    [field]: value
  }
  try {
    const res = await rowUpdateReq(params)
    if (res.code === 200) {
      ElMessage.success('保存成功')
    } else {
      ElMessage.error(res.msg || '保存失败')
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '保存失败')
  }
}

// 更新任务时间：所有任务并行更新，全部成功后再提示
const onUpdateTaskTime = async (row: NeedRow): Promise<void> => {
  const tasks = row.taskDetail ?? []
  if (tasks.length === 0) {
    ElMessage.warning('该需求暂无任务，请先分配任务')
    return
  }
  try {
    await Promise.all(
      tasks.map((t) =>
        updateTask({
          attachment: t.attachment,
          detail: t.detail,
          id: t.id,
          manpower: t.manpower,
          moduleId: t.moduleId,
          planBegin: row.sitStartDate, // 开始时间
          planTo: row.sitDate, // 结束时间
          responser: t.responser,
          status: t.status,
          summary: t.summary
        })
      )
    )
    ElMessage.success('任务时间更新成功')
    searchData()
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '任务时间更新失败')
  }
}

const onDateChange = (row: NeedRow, field: string, value: string | null): void => {
  const v = value || ''
  row[field] = v
  saveDateChange(row, field, v)
}

// 初始化登录凭证（因为cookie7天会失效）
const initToken = async (): Promise<void> => {
  const info = await window.api.getAccount() // { account, password } | undefined
  if (info) await userStore.login(info.account, info.password)
}

onMounted(() => {
  searchData()
  initToken()
})
</script>

<template>
  <div class="home-page">
    <el-card shadow="never" class="filter-card">
      <el-form inline>
        <el-form-item label="责任人">
          <el-select
            v-model="selectedResponserId"
            filterable
            remote
            clearable
            :remote-method="searchUsers"
            :loading="personnelLoading"
            placeholder="输入姓名搜索责任人"
            style="width: 200px"
            @focus="loadPersonnel"
            @change="onResponserChange"
            @clear="onResponserClear"
          >
            <el-option
              v-for="user in filteredOptions"
              :key="user.userId"
              :label="user.userName"
              :value="user.userId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="需求编号">
          <el-input
            v-model="filters.reqId"
            placeholder="请输入需求编号"
            clearable
            style="width: 160px"
          />
        </el-form-item>
        <el-form-item label="产品">
          <el-input
            v-model="filters.product"
            placeholder="请输入产品名称"
            clearable
            style="width: 160px"
          />
        </el-form-item>
        <el-form-item label="需求摘要">
          <el-input
            v-model="filters.summary"
            placeholder="请输入需求摘要"
            clearable
            style="width: 180px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="onApplyFilters">搜索</el-button>
          <el-button @click="onResetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table
        v-loading="isLoading"
        :data="needList"
        :empty-text="'暂无需求数据'"
        max-height="100%"
      >
        <el-table-column prop="sourceId" label="需求ID" width="90" />
        <el-table-column prop="summary" label="摘要" min-width="220" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">{{ row.statusName }}</template>
        </el-table-column>
        <el-table-column label="研发任务" width="90">
          <template #default="{ row }">{{ row.taskNum ?? '未分配' }}</template>
        </el-table-column>
        <el-table-column prop="deverName" label="研发负责人" width="110">
          <template #default="{ row }">{{ row.deverName || '未分配' }}</template>
        </el-table-column>
        <el-table-column prop="testerName" label="测试负责人" width="110">
          <template #default="{ row }">{{ row.testerName || '未分配' }}</template>
        </el-table-column>
        <el-table-column label="预计研发时间" width="300">
          <template #default="{ row }">
            <div class="cell-date-range">
              <el-date-picker
                v-model="row.sitStartDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="开始日期"
                size="small"
                clearable
                class="cell-date-picker"
                @change="onDateChange(row, 'sitStartDate', $event)"
              />
              <span class="date-separator">-</span>
              <el-date-picker
                v-model="row.sitDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="结束日期"
                size="small"
                clearable
                class="cell-date-picker"
                @change="onDateChange(row, 'sitDate', $event)"
              />
            </div>
          </template>
        </el-table-column>
        <el-table-column label="预计测试时间" width="300">
          <template #default="{ row }">
            <div class="cell-date-range">
              <el-date-picker
                v-model="row.uatStartDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="开始日期"
                size="small"
                clearable
                class="cell-date-picker"
                @change="onDateChange(row, 'uatStartDate', $event)"
              />
              <span class="date-separator">-</span>
              <el-date-picker
                v-model="row.uatDate"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="结束日期"
                size="small"
                clearable
                class="cell-date-picker"
                @change="onDateChange(row, 'uatDate', $event)"
              />
            </div>
          </template>
        </el-table-column>
        <el-table-column label="排期版本" width="90">
          <template #default="{ row }">{{ row.relCode || '无' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="options">
              <el-button size="small" link type="primary" @click="onStart(row)">分配任务</el-button>
              <el-button size="small" link type="primary" @click="onUpdateTaskTime(row)"
                >同步任务时间</el-button
              >
              <el-button size="small" link @click="onViewDetail(row)">任务详情</el-button>
            </div>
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

    <AddTaskDialog v-model="addTaskVisible" :req-id="currentReqId" @success="searchData" />

    <!-- 任务详情弹窗 -->
    <el-dialog v-model="detailVisible" title="任务详情" width="640px">
      <el-table :data="currentDetail" size="small">
        <el-table-column prop="id" label="任务编号" width="100" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">{{ row.statusName }}</template>
        </el-table-column>
        <el-table-column label="负责人" width="120">
          <template #default="{ row }">{{ row.responserName || '未分配' }}</template>
        </el-table-column>
        <el-table-column label="计划完成">
          <template #default="{ row }">{{ row.planTo || '暂未设置' }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<style scoped>
.home-page {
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

.cell-date-range {
  display: flex;
  align-items: center;
  gap: 6px;
}

.cell-date-range .cell-date-picker {
  flex: 1;
  min-width: 0;
}

.date-separator {
  flex-shrink: 0;
  color: var(--sepp-text-secondary);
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
.options {
  text-align: end;
}
.options .el-button {
  margin: 0;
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
