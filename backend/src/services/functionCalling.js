import { caseService } from './caseService.js';
import { documentService } from './documentService.js';

export const functionCalling = {
  async executeTool(toolName, args, res) {
    try {
      switch (toolName) {
        case 'create_case':
          return await this.createCase(args);
        
        case 'get_case':
          return await this.getCase(args);
        
        case 'list_cases':
          return await this.listCases(args);
        
        case 'update_case_info':
          return await this.updateCaseInfo(args);
        
        case 'add_case_info':
          return await this.addCaseInfo(args);
        
        case 'generate_document':
          return await this.generateDocument(args, res);
        
        case 'update_document':
          return await this.updateDocument(args);
        
        default:
          throw new Error(`Unknown tool: ${toolName}`);
      }
    } catch (error) {
      console.error(`Tool execution error (${toolName}):`, error);
      throw error;
    }
  },

  async createCase(args) {
    const { title, case_type, background } = args;
    const caseData = caseService.createCase({
      title,
      case_type,
      background
    });
    return {
      success: true,
      message: `已成功创建案件：${title}`,
      case_id: caseData.id,
      case: caseData
    };
  },

  async getCase(args) {
    const { case_id } = args;
    const caseData = caseService.getCase(case_id);
    if (!caseData) {
      return {
        success: false,
        message: '案件不存在'
      };
    }
    return {
      success: true,
      case: caseData
    };
  },

  async listCases(args) {
    const { status, case_type } = args;
    const cases = caseService.listCases({ status, case_type });
    return {
      success: true,
      cases,
      count: cases.length
    };
  },

  async updateCaseInfo(args) {
    const { case_id, field, value } = args;
    const updated = await caseService.updateCase(case_id, field, value);
    return {
      success: true,
      message: `已更新案件信息`,
      case: updated
    };
  },

  async addCaseInfo(args) {
    try {
      const { case_id, info_type, content } = args;
      
      // 验证参数
      if (!case_id) {
        return {
          success: false,
          message: '案件ID不能为空'
        };
      }
      if (!info_type) {
        return {
          success: false,
          message: '信息类型不能为空'
        };
      }
      if (!content) {
        return {
          success: false,
          message: '内容不能为空'
        };
      }
      
      const updated = await caseService.addCaseInfo(case_id, info_type, content);
      return {
        success: true,
        message: `已成功添加${info_type}信息`,
        case: updated
      };
    } catch (error) {
      console.error('addCaseInfo error:', error);
      return {
        success: false,
        message: error.message || '添加案件信息失败，请稍后重试'
      };
    }
  },

  async generateDocument(args, res) {
    const { case_id, doc_type, target = '法院', additional_requirements = '' } = args;
    
    // 如果是流式响应，使用流式生成
    if (res) {
      await documentService.generateDocumentStream(
        case_id,
        doc_type,
        target,
        additional_requirements,
        res
      );
      return {
        success: true,
        message: `正在生成${doc_type}...`
      };
    } else {
      const document = await documentService.generateDocument(
        case_id,
        doc_type,
        target,
        additional_requirements
      );
      return {
        success: true,
        message: `已生成${doc_type}`,
        document
      };
    }
  },

  async updateDocument(args) {
    const { document_id, content } = args;
    const updated = documentService.updateDocument(document_id, content);
    return {
      success: true,
      message: '已更新材料',
      document: updated
    };
  }
};

