<template>
  <div class="settings-page">
    <div class="page-header">
      <button @click="$router.back()" class="back-button">
        <FaArrowLeft /> 返回
      </button>
      <h1>个人信息设置</h1>
    </div>

    <div class="settings-content">
      <div class="settings-intro">
        <p>维护您的个人信息，这些信息将作为所有案件的上下文，帮助 AI 更好地理解您的需求。</p>
      </div>

      <div
        v-for="(category, categoryKey) in profileCategories"
        :key="categoryKey"
        class="profile-category"
      >
        <div class="category-header">
          <h3>{{ category.label }}</h3>
          <p class="category-desc">{{ category.description }}</p>
        </div>

        <div class="fields-list">
          <div
            v-for="field in category.fields"
            :key="field.key"
            class="field-item"
          >
            <label class="field-label">{{ field.label }}</label>
            <input
              v-if="field.type === 'text'"
              v-model="profileData[categoryKey][field.key]"
              type="text"
              :placeholder="field.placeholder"
              class="field-input"
              @blur="saveField(categoryKey, field.key)"
            />
            <textarea
              v-else-if="field.type === 'textarea'"
              v-model="profileData[categoryKey][field.key]"
              :placeholder="field.placeholder"
              class="field-textarea"
              rows="3"
              @blur="saveField(categoryKey, field.key)"
            ></textarea>
            <select
              v-else-if="field.type === 'select'"
              v-model="profileData[categoryKey][field.key]"
              class="field-select"
              @change="saveField(categoryKey, field.key)"
            >
              <option value="">{{ field.placeholder }}</option>
              <option
                v-for="option in field.options"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <div class="save-section">
        <button @click="saveAll" class="save-button">
          <FaSave /> 保存所有信息
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { FaArrowLeft, FaSave } from 'vue-icons-plus/fa';
import api from '../api';

const router = useRouter();

// 个人信息分类定义
const profileCategories = {
  basic: {
    label: '基本信息',
    description: '您的个人基本信息',
    fields: [
      { key: 'name', label: '姓名', type: 'text', placeholder: '请输入您的姓名' },
      { key: 'gender', label: '性别', type: 'select', placeholder: '请选择', options: [
        { value: '男', label: '男' },
        { value: '女', label: '女' }
      ]},
      { key: 'birth_date', label: '出生日期', type: 'text', placeholder: 'YYYY-MM-DD' },
      { key: 'id_number', label: '身份证号', type: 'text', placeholder: '请输入身份证号' },
      { key: 'phone', label: '联系电话', type: 'text', placeholder: '请输入联系电话' },
      { key: 'email', label: '电子邮箱', type: 'text', placeholder: '请输入电子邮箱' }
    ]
  },
  address: {
    label: '地址信息',
    description: '您的居住地址和联系地址',
    fields: [
      { key: 'residence_address', label: '居住地址', type: 'textarea', placeholder: '请输入详细居住地址' },
      { key: 'mailing_address', label: '邮寄地址', type: 'textarea', placeholder: '请输入邮寄地址（如与居住地址不同）' },
      { key: 'registered_address', label: '户籍地址', type: 'textarea', placeholder: '请输入户籍地址' }
    ]
  },
  professional: {
    label: '职业信息',
    description: '您的职业和工作相关信息',
    fields: [
      { key: 'occupation', label: '职业', type: 'text', placeholder: '请输入您的职业' },
      { key: 'company', label: '工作单位', type: 'text', placeholder: '请输入工作单位名称' },
      { key: 'position', label: '职位', type: 'text', placeholder: '请输入职位' },
      { key: 'work_address', label: '工作地址', type: 'textarea', placeholder: '请输入工作地址' },
      { key: 'work_phone', label: '工作电话', type: 'text', placeholder: '请输入工作电话' }
    ]
  },
  legal: {
    label: '法律相关信息',
    description: '与法律事务相关的信息',
    fields: [
      { key: 'legal_representative', label: '法定代理人', type: 'text', placeholder: '如有法定代理人，请输入姓名' },
      { key: 'lawyer', label: '委托律师', type: 'text', placeholder: '如有委托律师，请输入律师姓名' },
      { key: 'law_firm', label: '律师事务所', type: 'text', placeholder: '请输入律师事务所名称' },
      { key: 'legal_notes', label: '法律相关备注', type: 'textarea', placeholder: '其他法律相关备注信息' }
    ]
  },
  financial: {
    label: '财务信息',
    description: '与案件相关的财务信息',
    fields: [
      { key: 'bank_name', label: '开户银行', type: 'text', placeholder: '请输入开户银行名称' },
      { key: 'bank_account', label: '银行账号', type: 'text', placeholder: '请输入银行账号' },
      { key: 'financial_status', label: '财务状况说明', type: 'textarea', placeholder: '简要说明您的财务状况' }
    ]
  },
  other: {
    label: '其他信息',
    description: '其他可能需要的信息',
    fields: [
      { key: 'emergency_contact', label: '紧急联系人', type: 'text', placeholder: '请输入紧急联系人姓名' },
      { key: 'emergency_phone', label: '紧急联系电话', type: 'text', placeholder: '请输入紧急联系电话' },
      { key: 'notes', label: '备注', type: 'textarea', placeholder: '其他需要说明的信息' }
    ]
  }
};

// 初始化数据结构
const initProfileData = () => {
  const data = {};
  Object.keys(profileCategories).forEach(key => {
    data[key] = {};
    profileCategories[key].fields.forEach(field => {
      data[key][field.key] = '';
    });
  });
  return data;
};

const profileData = ref(initProfileData());
const saving = ref(false);

onMounted(async () => {
  await loadProfile();
});

const loadProfile = async () => {
  try {
    const { profile } = await api.getProfile();
    // 合并加载的数据到 profileData
    Object.keys(profileCategories).forEach(categoryKey => {
      if (profile[categoryKey]) {
        Object.keys(profile[categoryKey]).forEach(fieldKey => {
          if (profileData.value[categoryKey] && profileData.value[categoryKey].hasOwnProperty(fieldKey)) {
            profileData.value[categoryKey][fieldKey] = profile[categoryKey][fieldKey] || '';
          }
        });
      }
    });
  } catch (error) {
    console.error('Failed to load profile:', error);
  }
};

const saveField = async (category, field) => {
  try {
    await api.updateProfileField(category, field, profileData.value[category][field]);
  } catch (error) {
    console.error('Failed to save field:', error);
    alert('保存失败：' + (error.response?.data?.error || error.message));
  }
};

const saveAll = async () => {
  try {
    saving.value = true;
    await api.updateProfile(profileData.value);
    alert('保存成功！');
  } catch (error) {
    console.error('Failed to save profile:', error);
    alert('保存失败：' + (error.response?.data?.error || error.message));
  } finally {
    saving.value = false;
  }
};
</script>

<style scoped>
.settings-page {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 80px;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}

.back-button {
  padding: 8px 16px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 6px;
  background-color: #f0f0f0;
  color: #333;
}

.back-button svg {
  width: 14px;
  height: 14px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: #333;
  flex: 1;
}

.settings-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.settings-intro {
  background-color: #fff;
  border-radius: 12px;
  padding: 16px 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.settings-intro p {
  color: #666;
  line-height: 1.6;
  margin: 0;
}

.profile-category {
  background-color: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.category-header {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 2px solid #f0f0f0;
}

.category-header h3 {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.category-desc {
  font-size: 13px;
  color: #999;
  margin: 0;
}

.fields-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.field-input,
.field-textarea,
.field-select {
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  color: #333;
  background-color: #fff;
  transition: border-color 0.2s;
  font-family: inherit;
}

.field-input:focus,
.field-textarea:focus,
.field-select:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
}

.field-textarea {
  resize: vertical;
  min-height: 80px;
}

.field-select {
  cursor: pointer;
}

.save-section {
  background-color: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.save-button {
  padding: 12px 32px;
  background-color: #007bff;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 16px;
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
}

.save-button:hover {
  background-color: #0056b3;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 123, 255, 0.3);
}

.save-button:active {
  transform: translateY(0);
}

.save-button svg {
  width: 16px;
  height: 16px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .settings-page {
    padding: 12px;
  }

  .profile-category {
    padding: 16px;
  }

  .category-header h3 {
    font-size: 16px;
  }

  .save-button {
    width: 100%;
    justify-content: center;
  }
}
</style>

