import { Case } from '../models/Case.js';
import { aiService } from './aiService.js';
import db from '../db/index.js';

export const caseService = {
  createCase(data) {
    return Case.create(data);
  },

  getCase(id) {
    return Case.getById(id);
  },

  listCases(filters = {}) {
    return Case.getAll(filters);
  },

  async updateCase(id, field, value) {
    const caseData = Case.getById(id);
    if (!caseData) {
      throw new Error('Case not found');
    }

    const oldValue = caseData[field];
    
    // 处理特殊字段
    let updateData = {};
    if (field === 'parties_info' || field === 'evidence_list') {
      // 如果是JSON字段，需要解析和合并
      const current = caseData[field] || (field === 'parties_info' ? [] : []);
      if (Array.isArray(current)) {
        updateData[field] = [...current, JSON.parse(value)];
      } else {
        updateData[field] = JSON.parse(value);
      }
    } else if (field === 'case_details') {
      // 更新案件经过时，使用 LLM 解析时间线
      updateData[field] = value;
      try {
        const timeline = await parseCaseTimeline(value, caseData);
        updateData.case_timeline = timeline;
      } catch (error) {
        console.error('Failed to parse case timeline:', error);
        // 如果 LLM 解析失败，继续保存原始文本
      }
    } else {
      updateData[field] = value;
    }

    const updated = Case.update(id, updateData);

    // 记录更新
    const stmt = db.prepare(`
      INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      '信息更新',
      `更新了${field}字段`,
      JSON.stringify(oldValue),
      JSON.stringify(updateData[field])
    );

    return updated;
  },

  async addCaseInfo(id, infoType, content) {
    const caseData = Case.getById(id);
    if (!caseData) {
      throw new Error('Case not found');
    }

    // 将中文 info_type 映射为英文
    const infoTypeMap = {
      'party': 'party',
      '当事人': 'party',
      '当事人信息': 'party',
      'evidence': 'evidence',
      '证据': 'evidence',
      '证据信息': 'evidence',
      'detail': 'detail',
      '案件经过': 'detail',
      '案件进展': 'detail',
      '案件详情': 'detail',
      '详情': 'detail',
      '进展': 'detail'
    };

    const normalizedInfoType = infoTypeMap[infoType] || infoType.toLowerCase();
    let updateData = {};
    
    // 辅助函数：尝试解析 JSON，如果失败则返回对象
    const parseOrWrap = (str, defaultKey = 'content') => {
      try {
        // 尝试解析为 JSON
        const parsed = JSON.parse(str);
        // 如果是对象或数组，直接返回
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed;
        }
        // 如果是基本类型，包装成对象
        return { [defaultKey]: parsed };
      } catch (e) {
        // 如果解析失败，将普通文本包装成对象
        return { [defaultKey]: str };
      }
    };
    
    switch (normalizedInfoType) {
      case 'party':
        try {
          const parties = caseData.parties_info || [];
          const partyInfo = parseOrWrap(content, 'name');
          parties.push(partyInfo);
          updateData.parties_info = parties;
        } catch (error) {
          console.error('Failed to add party info:', error);
          throw new Error(`添加当事人信息失败: ${error.message}`);
        }
        break;
      case 'evidence':
        try {
          const evidence = caseData.evidence_list || [];
          const evidenceInfo = parseOrWrap(content, 'description');
          evidence.push(evidenceInfo);
          updateData.evidence_list = evidence;
        } catch (error) {
          console.error('Failed to add evidence:', error);
          throw new Error(`添加证据信息失败: ${error.message}`);
        }
        break;
      case 'detail':
        try {
          const details = caseData.case_details || '';
          const newDetails = details ? `${details}\n\n${content}` : content;
          updateData.case_details = newDetails;
          
          // 使用 LLM 梳理案件经过并生成时间线
          try {
            const timeline = await parseCaseTimeline(newDetails, caseData);
            updateData.case_timeline = timeline;
          } catch (error) {
            console.error('Failed to parse case timeline:', error);
            // 如果 LLM 解析失败，继续保存原始文本
          }
        } catch (error) {
          console.error('Failed to add case detail:', error);
          throw new Error(`添加案件进展失败: ${error.message}`);
        }
        break;
      default:
        throw new Error(`Unknown info type: ${infoType}. Supported types: party, evidence, detail`);
    }

    try {
      const updated = Case.update(id, updateData);

      // 记录更新
      const stmt = db.prepare(`
        INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
        VALUES (?, ?, ?, ?, ?)
      `);
      stmt.run(
        id,
        '信息添加',
        `添加了${infoType}信息`,
        null,
        content
      );

      return updated;
    } catch (error) {
      console.error('Failed to update case:', error);
      throw new Error(`更新案件记录失败: ${error.message}`);
    }
  }
};

// 使用 LLM 解析案件经过为时间线
async function parseCaseTimeline(caseDetails, caseData) {
  const systemPrompt = `你是一个专业的法律助手。请将案件经过文本解析为结构化的时间线数据。

要求：
1. 识别文本中的所有时间点（日期、时间）
2. 将每个时间点及其对应的事件内容提取出来
3. 按时间顺序排列
4. 返回 JSON 格式的数组，每个元素包含：
   - time: 时间字符串（格式：YYYY-MM-DD 或 YYYY-MM-DD HH:mm）
   - content: 该时间点的事件内容描述

如果没有明确的时间点，可以：
- 使用相对时间（如"初始阶段"、"后续"等）
- 或者将内容按段落分割，每个段落作为一个时间节点

返回格式示例：
[
  {
    "time": "2025-11-20",
    "content": "事故发生时间: 日 事故发生地点: 京沪高速上行100公里处"
  },
  {
    "time": "2025-11-25",
    "content": "重要进展: 问界车主失联 (跑路)"
  }
]`;

  const userPrompt = `案件标题：${caseData.title || '未命名案件'}
案件类型：${caseData.case_type || '未分类'}
案件背景：${caseData.background || '无'}

案件经过文本：
${caseDetails}

请解析上述案件经过，提取时间线信息。`;

  try {
    const response = await aiService.generateText(userPrompt, systemPrompt);
    
    // 尝试解析 JSON 响应
    let timeline;
    try {
      // 提取 JSON 部分（可能包含 markdown 代码块）
      const jsonMatch = response.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        timeline = JSON.parse(jsonMatch[0]);
      } else {
        timeline = JSON.parse(response);
      }
    } catch (parseError) {
      console.error('Failed to parse LLM response as JSON:', response);
      // 如果解析失败，返回一个简单的结构
      timeline = [{
        time: null,
        content: caseDetails
      }];
    }
    
    // 验证和清理时间线数据
    if (!Array.isArray(timeline)) {
      timeline = [{
        time: null,
        content: caseDetails
      }];
    }
    
    // 确保每个元素都有 time 和 content
    timeline = timeline.map(item => ({
      time: item.time || null,
      content: item.content || String(item)
    }));
    
    return timeline;
  } catch (error) {
    console.error('LLM timeline parsing error:', error);
    // 如果 LLM 调用失败，返回原始文本作为单个节点
    return [{
      time: null,
      content: caseDetails
    }];
  }
}

