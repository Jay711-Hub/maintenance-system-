<template>
  <div class="device-form">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>{{ isEdit ? '编辑设备' : '添加设备' }}</span>
          <el-button @click="$router.back()">返回</el-button>
        </div>
      </template>

      <el-form ref="formRef" :model="form" :rules="rules"
        :label-width="isMobile ? 'auto' : '120px'"
        :label-position="isMobile ? 'top' : 'right'"
        size="default">
        <el-divider content-position="left">基本信息</el-divider>
        <el-row :gutter="isMobile ? 0 : 20">
          <el-col :xs="24" :sm="8">
            <el-form-item label="行业场景" prop="industry">
              <el-select v-model="form.industry" style="width: 100%">
                <el-option label="工厂设备" value="工厂设备" />
                <el-option label="医疗设备" value="医疗设备" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="设备代号" prop="machineCode">
              <el-input v-model="form.machineCode" placeholder="例如: CNC-01 / 3D-IPU6" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="设备类别" prop="category">
              <el-select v-model="form.category" style="width: 100%" filterable allow-create placeholder="选择或输入类别">
                <el-option v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="产品型号" prop="modelConfig">
              <el-select v-model="form.modelConfig" style="width: 100%" filterable allow-create>
                <el-option
                  v-for="opt in modelOptions"
                  :key="opt"
                  :label="opt"
                  :value="opt"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="isMobile ? 0 : 20">
          <el-col :xs="24" :sm="8">
            <el-form-item label="设备序列号" prop="serialNumber">
              <el-input v-model="form.serialNumber" placeholder="例如: SN250100000" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">所属单位信息</el-divider>
        <el-row :gutter="isMobile ? 0 : 20">
          <el-col :xs="24" :sm="12">
            <el-form-item label="所属单位" prop="hospitalName">
              <el-input v-model="form.hospitalName" placeholder="例如: 示例工厂A / 示例医院A" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="12">
            <el-form-item label="单位地址" prop="hospitalAddress">
              <el-input v-model="form.hospitalAddress" placeholder="例如: 演示工业园 1 号厂房" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">时间信息</el-divider>
        <el-row :gutter="isMobile ? 0 : 20">
          <el-col :xs="24" :sm="8">
            <el-form-item label="发货时间" prop="shippingDate">
              <el-date-picker v-model="form.shippingDate" type="date" placeholder="选择日期" style="width: 100%" value-format="YYYY-MM-DD" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="验收时间" prop="acceptanceDate">
              <el-date-picker v-model="form.acceptanceDate" type="date" placeholder="选择日期" style="width: 100%" value-format="YYYY-MM-DD" />
            </el-form-item>
          </el-col>
          <el-col :xs="24" :sm="8">
            <el-form-item label="保修年限" prop="warrantyYears">
              <el-select v-model="form.warrantyYears" style="width: 100%">
                <el-option v-for="y in 8" :key="y" :label="y+'年'" :value="y+'年'" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">维保设置</el-divider>
        <el-row :gutter="isMobile ? 0 : 20">
          <el-col :xs="24" :sm="8">
            <el-form-item label="保养频次" prop="frequency">
              <el-select v-model="form.frequency" style="width: 100%">
                <el-option label="1次/年" value="1次/年" />
                <el-option label="2次/年" value="2次/年" />
                <el-option label="4次/年" value="4次/年" />
                <el-option label="12次/年（月度巡检）" value="12次/年" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">备注</el-divider>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="其他备注信息" />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :loading="saving" @click="handleSave">{{ isEdit ? '保存修改' : '添加设备' }}</el-button>
          <el-button @click="$router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getDeviceById, addDevice, updateDevice } from '../api/devices'
import { getRecordsByDevice } from '../api/maintenance'
import { calcNextMaintenanceDate, getLastMaintenanceDate } from '../utils/maintenance'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const formRef = ref(null)
const saving = ref(false)
const isEdit = computed(() => !!route.params.id)
const isMobile = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

const modelOptions3D = [
  'WIL Mate元及', 'WIL Mate元相', 'WIL Mate元实', 'WIL Mate天实',
  'WIL Mate元越', 'WIL Mate天越', 'WIL Mate安实', 'WIL Mate安越'
]

const modelOptions2D = [
  'WIL AGIL Max', 'WIL AGIL Max Precede', 'WIL AGIL Touch',
  'WIL AGIL Precede', 'WIL UniC Max Precede', 'WIL UniC Compact', 'WIL UniC Precede'
]

const categoryOptions = computed(() => form.industry === '工厂设备'
  ? ['机床设备', '自动化产线', '动力设备', '起重设备', '检测设备']
  : ['手术设备', '影像设备', '生命支持', '检验设备', '内镜设备'])
const modelOptions = computed(() => [...modelOptions3D, ...modelOptions2D])

const form = reactive({
  industry: '工厂设备',
  category: '',
  hospitalName: '',
  hospitalAddress: '',
  machineCode: '',
  modelConfig: '',
  serialNumber: '',
  shippingDate: '',
  acceptanceDate: '',
  warrantyYears: '1年',
  frequency: '2次/年',
  remark: ''
})

const rules = {
  industry: [{ required: true, message: '请选择行业场景', trigger: 'change' }],
  category: [{ required: true, message: '请选择或输入设备类别', trigger: 'change' }],
  hospitalName: [{ required: true, message: '请输入所属单位', trigger: 'blur' }],
  machineCode: [{ required: true, message: '请输入机器代号', trigger: 'blur' }],
  serialNumber: [{ required: true, message: '请输入机器序列号', trigger: 'blur' }]
}

watch(() => form.industry, () => { form.category = '' })

async function computeNextDate() {
  const records = await getRecordsByDevice(route.params.id)
  const lastDate = getLastMaintenanceDate(records)
  if (lastDate) {
    return calcNextMaintenanceDate(lastDate, form.frequency)
  }
  if (form.acceptanceDate) {
    return calcNextMaintenanceDate(form.acceptanceDate, form.frequency)
  }
  return ''
}

function handleSave() {
  if (!formRef.value) return
  formRef.value.validate(async (valid) => {
    if (!valid) return
    saving.value = true

    const data = { ...form }
    const nextDate = await computeNextDate()
    if (isEdit.value) {
      await updateDevice(route.params.id, { ...data, nextMaintenanceDate: nextDate })
      ElMessage.success('设备信息更新成功')
    } else {
      await addDevice({ ...data, nextMaintenanceDate: nextDate })
      ElMessage.success('设备添加成功')
    }
    saving.value = false
    router.push('/devices')
  })
}

onMounted(async () => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  if (isEdit.value) {
    const device = await getDeviceById(route.params.id)
    if (device) {
      Object.assign(form, { industry: '医疗设备' }, device)
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 16px;
  font-weight: 500;
}
</style>
