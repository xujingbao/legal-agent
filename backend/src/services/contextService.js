import { Case } from '../models/Case.js';
import { ChatHistory } from '../models/ChatHistory.js';
import { UserProfile } from '../models/UserProfile.js';
import { Document } from '../models/Document.js';
import { aiService } from './aiService.js';
import db from '../db/index.js';

const RECENT_MSG_LIMIT = 10;
const SUMMARY_TRIGGER_THRESHOLD = 16;

/**
 * 案件完整性字段定义：每个字段的权重和描述。
 * weight 越大，对案件完整性影响越大。
 */
const COMPLETENESS_FIELDS = [
  { key: 'title',        label: '案件标题',   weight: 10, check: v => !!v },
  { key: 'case_type',    label: '案件类型',   weight: 8,  check: v => !!v },
  { key: 'background',   label: '案件背景',   weight: 15, check: v => !!v && v.length > 10 },
  { key: 'parties_info', label: '当事人信息', weight: 20, check: v => Array.isArray(v) && v.length > 0 },
  { key: 'case_details', label: '案件经过',   weight: 25, check: v => !!v && v.length > 20 },
  { key: 'evidence_list', label: '证据清单',  weight: 22, check: v => Array.isArray(v) && v.length > 0 },
];

export const contextService = {

  /**
   * 分析案件的完整性，返回分数和缺失项。
   */
  analyzeCaseCompleteness(caseData) {
    if (!caseData) return { score: 0, filled: [], missing: COMPLETENESS_FIELDS.map(f => f.label), suggestions: [] };

    let totalWeight = 0;
    let filledWeight = 0;
    const filled = [];
    const missing = [];
    const suggestions = [];

    for (const field of COMPLETENESS_FIELDS) {
      totalWeight += field.weight;
      if (field.check(caseData[field.key])) {
        filledWeight += field.weight;
        filled.push(field.label);
      } else {
        missing.push(field.label);
        suggestions.push(buildSuggestion(field.key));
      }
    }

    const score = Math.round((filledWeight / totalWeight) * 100);
    return { score, filled, missing, suggestions };
  },

  /**
   * 为 AI 构建结构化的案件上下文（替代原始 JSON dump）。
   */
  buildCaseContext(caseData) {
    if (!caseData) return '';

    const parts = [];
    parts.push(`【案件概要】`);
    parts.push(`案件ID: ${caseData.id}`);
    parts.push(`标题: ${caseData.title}`);
    parts.push(`类型: ${caseData.case_type || '未设置'}`);
    parts.push(`状态: ${caseData.status}`);
    parts.push(`创建时间: ${caseData.created_at}`);
    parts.push(`最后更新: ${caseData.updated_at}`);

    if (caseData.background) {
      parts.push(`\n【案件背景】`);
      parts.push(caseData.background);
    }

    if (caseData.parties_info && caseData.parties_info.length > 0) {
      parts.push(`\n【当事人信息】(共${caseData.parties_info.length}方)`);
      caseData.parties_info.forEach((p, i) => {
        const desc = typeof p === 'string' ? p : formatParty(p);
        parts.push(`${i + 1}. ${desc}`);
      });
    }

    if (caseData.case_details) {
      parts.push(`\n【案件经过】`);
      parts.push(caseData.case_details);
    }

    if (caseData.case_timeline && caseData.case_timeline.length > 0) {
      parts.push(`\n【时间线】`);
      caseData.case_timeline.forEach(item => {
        parts.push(`- ${item.time || '未知时间'}: ${item.content}`);
      });
    }

    if (caseData.evidence_list && caseData.evidence_list.length > 0) {
      parts.push(`\n【证据清单】(共${caseData.evidence_list.length}项)`);
      caseData.evidence_list.forEach((e, i) => {
        const desc = typeof e === 'string' ? e : formatEvidence(e);
        parts.push(`${i + 1}. ${desc}`);
      });
    }

    const completeness = this.analyzeCaseCompleteness(caseData);
    parts.push(`\n【案件完整度】${completeness.score}%`);
    if (completeness.missing.length > 0) {
      parts.push(`待补充: ${completeness.missing.join('、')}`);
    }

    const documents = Document.getByCaseId(caseData.id);
    if (documents && documents.length > 0) {
      parts.push(`\n【已生成材料】(共${documents.length}份)`);
      documents.forEach(doc => {
        parts.push(`- ${doc.title || doc.doc_type} (v${doc.version})`);
      });
    }

    return parts.join('\n');
  },

  /**
   * 获取案件的近期活动摘要。
   */
  getCaseActivity(caseId, limit = 5) {
    const stmt = db.prepare(`
      SELECT * FROM case_updates
      WHERE case_id = ?
      ORDER BY created_at DESC
      LIMIT ?
    `);
    return stmt.all(caseId, limit);
  },

  /**
   * 智能加载对话历史：当消息过多时，摘要旧消息 + 保留近期完整消息。
   */
  async loadSmartHistory(caseId, forceLimit) {
    const allHistory = ChatHistory.getByCaseId(caseId, 200);

    if (allHistory.length <= (forceLimit || SUMMARY_TRIGGER_THRESHOLD)) {
      return { messages: allHistory, hasSummary: false };
    }

    const recentMessages = allHistory.slice(-RECENT_MSG_LIMIT);
    const olderMessages = allHistory.slice(0, -RECENT_MSG_LIMIT);

    const existingSummary = this._getCachedSummary(caseId, olderMessages.length);
    if (existingSummary) {
      return {
        messages: recentMessages,
        hasSummary: true,
        summary: existingSummary
      };
    }

    try {
      const summary = await this._summarizeMessages(olderMessages, caseId);
      this._cacheSummary(caseId, olderMessages.length, summary);
      return {
        messages: recentMessages,
        hasSummary: true,
        summary
      };
    } catch (error) {
      console.error('Failed to summarize conversation:', error);
      return {
        messages: allHistory.slice(-20),
        hasSummary: false
      };
    }
  },

  /**
   * 为 AI 构建完整的消息数组（包含系统提示、用户信息、案件上下文、历史摘要）。
   */
  async buildMessagesForAI(systemPrompt, caseId, userMessage) {
    const messages = [{ role: 'system', content: systemPrompt }];

    const userContext = UserProfile.getFormattedContext();
    if (userContext) {
      messages.push({ role: 'system', content: userContext });
    }

    if (caseId) {
      const normalizedCaseId = parseInt(caseId);
      const caseData = Case.getById(normalizedCaseId);

      if (caseData) {
        const structuredContext = this.buildCaseContext(caseData);
        messages.push({ role: 'system', content: `当前案件信息：\n${structuredContext}` });

        const completeness = this.analyzeCaseCompleteness(caseData);
        if (completeness.missing.length > 0 && completeness.score < 80) {
          messages.push({
            role: 'system',
            content: `【引导提示】案件信息完整度为${completeness.score}%，` +
              `还缺少以下关键信息：${completeness.missing.join('、')}。\n` +
              `建议：${completeness.suggestions.join(' ')}\n` +
              `请在回复中适时引导用户补充这些信息，但不要一次询问所有缺失项，根据对话自然推进。`
          });
        }

        const recentActivity = this.getCaseActivity(normalizedCaseId, 3);
        if (recentActivity.length > 0) {
          const activityText = recentActivity.map(a =>
            `- [${a.created_at}] ${a.update_type}: ${a.description}`
          ).join('\n');
          messages.push({
            role: 'system',
            content: `【近期操作记录】\n${activityText}`
          });
        }
      }

      const historyResult = await this.loadSmartHistory(normalizedCaseId);

      if (historyResult.hasSummary && historyResult.summary) {
        messages.push({
          role: 'system',
          content: `【之前对话的摘要】\n${historyResult.summary}\n（以下是最近的对话记录）`
        });
      }

      historyResult.messages.forEach(h => {
        if (h.case_id === normalizedCaseId) {
          messages.push({ role: h.role, content: h.content });
        }
      });
    } else {
      messages.push({
        role: 'system',
        content: '重要提示：这是一个全新的对话。请只根据用户当前输入的内容创建案件，不要参考任何历史对话中的旧案件信息。每次只创建一个案件。'
      });
    }

    messages.push({ role: 'user', content: userMessage });
    return messages;
  },

  // -- 内部方法 --

  _getCachedSummary(caseId, msgCount) {
    try {
      const stmt = db.prepare(
        `SELECT summary FROM conversation_summaries WHERE case_id = ? AND message_count = ?`
      );
      const row = stmt.get(caseId, msgCount);
      return row ? row.summary : null;
    } catch {
      return null;
    }
  },

  _cacheSummary(caseId, msgCount, summary) {
    try {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO conversation_summaries (case_id, message_count, summary, created_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `);
      stmt.run(caseId, msgCount, summary);
    } catch (error) {
      console.error('Failed to cache summary:', error);
    }
  },

  async _summarizeMessages(messages, caseId) {
    const conversationText = messages.map(m =>
      `[${m.role === 'user' ? '用户' : 'AI助手'}]: ${m.content}`
    ).join('\n');

    const systemPrompt = `你是一个法律案件对话摘要生成器。请将以下案件对话历史精炼为一份摘要，保留关键法律信息。

要求：
1. 保留所有提到的法律事实、日期、金额、人名、地点
2. 保留用户表达的诉求和目标
3. 保留AI给出的重要法律建议
4. 忽略寒暄、重复确认等非关键内容
5. 摘要不超过500字
6. 使用第三人称描述`;

    const userPrompt = `请为案件ID ${caseId} 的以下对话生成摘要：\n\n${conversationText}`;

    return await aiService.generateText(userPrompt, systemPrompt);
  }
};

function buildSuggestion(fieldKey) {
  const map = {
    title: '请为案件设定一个清晰的标题。',
    case_type: '请确认案件类型（如合同纠纷、人身损害等）。',
    background: '请引导用户详细描述案件背景。',
    parties_info: '请引导用户提供各方当事人的姓名、身份信息和联系方式。',
    case_details: '请引导用户按时间顺序描述案件的详细经过。',
    evidence_list: '请引导用户列举已有的证据（合同、聊天记录、转账凭证等）。',
  };
  return map[fieldKey] || '';
}

function formatParty(party) {
  if (!party || typeof party !== 'object') return String(party);
  const parts = [];
  if (party.name) parts.push(party.name);
  if (party.role) parts.push(`(${party.role})`);
  if (party.type) parts.push(`[${party.type}]`);
  if (party.id_number) parts.push(`身份证: ${party.id_number}`);
  if (party.phone) parts.push(`电话: ${party.phone}`);
  if (party.address) parts.push(`地址: ${party.address}`);
  return parts.length > 0 ? parts.join(' ') : JSON.stringify(party);
}

function formatEvidence(evidence) {
  if (!evidence || typeof evidence !== 'object') return String(evidence);
  const parts = [];
  if (evidence.name || evidence.description) parts.push(evidence.name || evidence.description);
  if (evidence.type) parts.push(`[${evidence.type}]`);
  if (evidence.source) parts.push(`来源: ${evidence.source}`);
  return parts.length > 0 ? parts.join(' ') : JSON.stringify(evidence);
}
