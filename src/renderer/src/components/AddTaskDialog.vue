<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage, ElSelect } from 'element-plus'
import { createCms, queryPersonnel, queryReq } from '../api'
import { daysBetweenNoWeek, getCurrentDateTime } from '../utils/date'
import { useUserStore } from '../stores/user'

// 新增任务对话框，对应小程序 addTask 页面（接口不支持批量，循环提交）

const props = defineProps<{
  modelValue: boolean
  reqId: number | string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success'): void
}>()

const userStore = useUserStore()

const need = ref<Record<string, unknown>>({})
const isSubmitting = ref(false)

// 责任人联想搜索（人员列表一次加载后本地过滤）
interface PersonnelOption {
  userId: number
  userName: string
}
const personnelOptions = ref<PersonnelOption[]>([])
const filteredOptions = ref<PersonnelOption[]>([])
const personnelLoading = ref(false)
const selectedIds = ref<number[]>([])
const selectRef = ref<InstanceType<typeof ElSelect> | null>(null)

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

interface FromData {
  reqId: string
  status: number
  spliter: string
  splitDate: string
  responser: string
  manpower: string
  moduleId: string
  planBegin: string
  planTo: string
  summary: string
  detail: string
  attachment: string
}

const fromData = ref<FromData>({
  reqId: '',
  status: 1,
  spliter: '',
  splitDate: '',
  responser: '',
  manpower: '',
  moduleId: '',
  planBegin: '',
  planTo: '',
  summary: '',
  detail: '',
  attachment: ''
})

// 需求详情（初始化表单用，后端字段按需取值）
interface NeedDetail {
  id: number | string
  uiResource?: string
  sitStartDate?: string
  sitDate?: string
  moduleId?: string
  summary?: string
  [key: string]: unknown
}

const initData = async (): Promise<void> => {
  const res = await queryReq({ reqId: props.reqId })
  const item = res.list[0] as unknown as NeedDetail
  need.value = item
  fromData.value = {
    detail: item.uiResource ?? '',
    manpower: String(daysBetweenNoWeek(item.sitStartDate ?? '', item.sitDate ?? '') || ''),
    moduleId: item.moduleId ?? '',
    planBegin: item.sitStartDate ?? '',
    planTo: item.sitDate ?? '',
    reqId: String(item.id),
    responser: '',
    splitDate: getCurrentDateTime('YYYY-MM-DD'),
    spliter: String(userStore.userInfo?.userId),
    status: 1,
    summary: item.summary ?? '',
    attachment: ''
  }
  selectedIds.value = []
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

watch(visible, (value) => {
  if (value) {
    initData().catch((err) => {
      ElMessage.error(err instanceof Error ? err.message : '数据加载失败')
    })
  }
})

const onManpowerChange = (value: string | number): void => {
  fromData.value.manpower = String(value)
}

// 选中/取消后清空搜索词并重置联想列表，方便连续搜索下一位责任人
const onValueChange = (): void => {
  // el-select 实例运行时暴露 states（含输入框搜索词），类型声明未包含，断言访问
  const select = selectRef.value as unknown as { states: { inputValue: string } } | null
  if (select) {
    select.states.inputValue = ''
  }
  searchUsers('')
}

const submitTask = async (): Promise<void> => {
  if (isSubmitting.value) return
  // 表单验证
  if (!need.value.sitStartDate) {
    ElMessage.warning('请选择计划开始日期')
    return
  }
  if (!need.value.sitDate) {
    ElMessage.warning('请选择计划结束日期')
    return
  }
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请选择责任人')
    return
  }

  isSubmitting.value = true
  try {
    // 循环调用（接口不支持批量），接口限频，每次间隔 1 秒
    const results: number[] = []
    for (let i = 0; i < selectedIds.value.length; i++) {
      const res = await createCms({ ...fromData.value, responser: selectedIds.value[i] })
      results.push(res)
      if (i < selectedIds.value.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
    }
    const allSuccess = results.every((res) => res > 0)
    if (allSuccess) {
      ElMessage.success(`成功创建 ${results.length} 个任务`)
      visible.value = false
      emit('success')
    } else {
      ElMessage.warning('部分任务创建失败')
    }
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : '提交失败，请重试')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <el-dialog v-model="visible" title="分配任务" width="720px" :close-on-click-modal="false">
    <el-descriptions :column="1" border size="small" class="add-task-need">
      <el-descriptions-item label="需求摘要">{{ fromData.summary || '-' }}</el-descriptions-item>
      <el-descriptions-item label="需求编号">{{ fromData.reqId || '-' }}</el-descriptions-item>
    </el-descriptions>

    <el-form label-width="90px" class="add-task-form">
      <el-row :gutter="16">
        <el-col :span="12">
          <el-form-item label="计划开始">
            <el-date-picker
              v-model="fromData.planBegin"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="开始日期"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="计划结束">
            <el-date-picker
              v-model="fromData.planTo"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="结束日期"
              style="width: 100%"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="所需人日">
            <el-input-number v-model="fromData.manpower" :min="0" @change="onManpowerChange" />
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item label="责任人">
            <el-select
              ref="selectRef"
              v-model="selectedIds"
              multiple
              filterable
              remote
              clearable
              :remote-method="searchUsers"
              :loading="personnelLoading"
              placeholder="输入姓名搜索责任人（可多选）"
              style="width: 100%"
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
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="isSubmitting" @click="submitTask">提交</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.add-task-need {
  margin-bottom: 16px;
}

.add-task-form {
  margin-top: 16px;
}
</style>
