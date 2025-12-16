import { Document } from '../models/Document.js';
import { Case } from '../models/Case.js';
import { aiService } from './aiService.js';
import db from '../db/index.js';

export const documentService = {
  async generateDocument(caseId, docType, target = '法院', additionalRequirements = '') {
    const caseData = Case.getById(caseId);
    if (!caseData) {
      throw new Error('Case not found');
    }

    // 构建提示词
    const prompt = this.buildDocumentPrompt(caseData, docType, target, additionalRequirements);

    // 调用AI生成内容
    const content = await aiService.generateText(prompt);

    // 保存文档
    const title = `${caseData.title} - ${docType}`;
    const document = Document.create({
      case_id: caseId,
      doc_type: docType,
      title,
      content
    });

    // 记录更新
    const stmt = db.prepare(`
      INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      caseId,
      '材料生成',
      `生成了${docType}`,
      null,
      JSON.stringify({ doc_id: document.id, doc_type: docType })
    );

    return document;
  },

  buildDocumentPrompt(caseData, docType, target, additionalRequirements) {
    let prompt = `请为以下案件生成一份${docType}，提交给${target}。\n\n`;
    
    prompt += `案件信息：\n`;
    prompt += `标题：${caseData.title}\n`;
    if (caseData.case_type) {
      prompt += `案件类型：${caseData.case_type}\n`;
    }
    if (caseData.background) {
      prompt += `案件背景：${caseData.background}\n`;
    }
    if (caseData.parties_info) {
      prompt += `当事人信息：${JSON.stringify(caseData.parties_info, null, 2)}\n`;
    }
    if (caseData.case_details) {
      prompt += `案件经过：${caseData.case_details}\n`;
    }
    if (caseData.evidence_list) {
      prompt += `证据清单：${JSON.stringify(caseData.evidence_list, null, 2)}\n`;
    }
    
    if (additionalRequirements) {
      prompt += `\n额外要求：${additionalRequirements}\n`;
    }
    
    prompt += `\n请生成专业、规范的法律文书，符合${target}的要求。`;
    
    return prompt;
  },

  async generateDocumentStream(caseId, docType, target, additionalRequirements, res) {
    const caseData = Case.getById(caseId);
    if (!caseData) {
      throw new Error('Case not found');
    }

    const prompt = this.buildDocumentPrompt(caseData, docType, target, additionalRequirements);
    
    // 流式生成内容
    let fullContent = '';
    await aiService.generateTextStream(prompt, (chunk) => {
      fullContent += chunk;
      res.write(`data: ${JSON.stringify({ type: 'content', content: chunk })}\n\n`);
    });

    // 保存文档
    const title = `${caseData.title} - ${docType}`;
    const document = Document.create({
      case_id: caseId,
      doc_type: docType,
      title,
      content: fullContent
    });

    // 记录更新
    const stmt = db.prepare(`
      INSERT INTO case_updates (case_id, update_type, description, old_value, new_value)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(
      caseId,
      '材料生成',
      `生成了${docType}`,
      null,
      JSON.stringify({ doc_id: document.id, doc_type: docType })
    );

    res.write(`data: ${JSON.stringify({ type: 'done', document_id: document.id })}\n\n`);
  },

  getDocument(id) {
    return Document.getById(id);
  },

  getCaseDocuments(caseId) {
    return Document.getByCaseId(caseId);
  },

  updateDocument(id, content) {
    return Document.update(id, content);
  }
};

