import { aiService } from './aiService.js';
import { functionCalling } from './functionCalling.js';
import { ChatHistory } from '../models/ChatHistory.js';
import { Case } from '../models/Case.js';
import { tools } from '../tools/index.js';

const SYSTEM_PROMPT = `你是一个专业的法律助手，帮助用户管理法律案件并生成诉讼材料。

你的能力包括：
1. 帮助用户创建新案件，记录案件背景和基本信息
2. 通过对话引导用户完善案件信息（当事人、案件经过、证据等）
3. 为案件生成各类诉讼材料（起诉书、答辩状、证据清单等），适用于法院或检察院
4. 回答法律相关问题，提供专业建议

工作流程：
- 当用户要创建新案件时，引导用户描述案件背景，然后调用create_case工具
- 在案件对话中，主动询问和引导用户补充案件细节，使用update_case_info或add_case_info工具
- 当用户需要生成诉讼材料时，先确认案件信息是否完整，然后调用generate_document工具
- 所有操作都要记录，确保用户可以随时查看和跟进案件

回复要专业、清晰、友好，主动引导用户完善信息。`;

export const chatService = {
  async handleStreamingChat(message, caseId, res) {
    try {
      // 保存用户消息
      const userMessage = {
        role: 'user',
        content: message
      };
      ChatHistory.create({
        case_id: caseId || null,
        role: 'user',
        content: message
      });

      // 构建消息历史
      const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
      
      // 如果有案件ID，加载案件信息和历史对话
      if (caseId) {
        const caseData = Case.getById(caseId);
        if (caseData) {
          messages.push({
            role: 'system',
            content: `当前案件信息：${JSON.stringify(caseData, null, 2)}`
          });
        }

        // 加载最近的对话历史
        const history = ChatHistory.getByCaseId(caseId, 10);
        history.forEach(h => {
          messages.push({
            role: h.role,
            content: h.content
          });
        });
      } else {
        // 加载最近的通用对话历史
        const history = ChatHistory.getRecent(10);
        history.forEach(h => {
          messages.push({
            role: h.role,
            content: h.content
          });
        });
      }

      messages.push(userMessage);

      // 发送初始消息
      res.write(`data: ${JSON.stringify({ type: 'start' })}\n\n`);

      // 调用AI，支持工具调用
      let assistantContent = '';
      let toolCall = null;
      let toolCallBuffer = {};

      const stream = await aiService.getChatStream(messages, tools);
      
      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;
        
        // 处理工具调用
        if (delta?.tool_calls) {
          for (const toolCallDelta of delta.tool_calls) {
            const index = toolCallDelta.index || 0;
            if (!toolCallBuffer[index]) {
              toolCallBuffer[index] = {
                index,
                id: toolCallDelta.id || '',
                name: '',
                arguments: ''
              };
            }
            
            if (toolCallDelta.function?.name) {
              toolCallBuffer[index].name = toolCallDelta.function.name;
            }
            if (toolCallDelta.function?.arguments) {
              toolCallBuffer[index].arguments += toolCallDelta.function.arguments;
            }
          }
        }

        // 处理内容
        const content = delta?.content || '';
        if (content) {
          assistantContent += content;
          res.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
        }
      }

      // 检查是否有工具调用
      const toolCalls = Object.values(toolCallBuffer);
      if (toolCalls.length > 0) {
        toolCall = toolCalls[0]; // 取第一个工具调用
        
        try {
          const args = JSON.parse(toolCall.arguments || '{}');
          res.write(`data: ${JSON.stringify({ type: 'tool_call', tool: toolCall.name, args })}\n\n`);
          
          const toolCallResult = await functionCalling.executeTool(toolCall.name, args, res);

          // 将工具结果添加到消息中
          messages.push({
            role: 'assistant',
            content: assistantContent || null,
            tool_calls: [{
              id: toolCall.id,
              type: 'function',
              function: {
                name: toolCall.name,
                arguments: toolCall.arguments
              }
            }]
          });

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(toolCallResult)
          });

          // 继续对话，生成最终回复
          assistantContent = '';
          const continueStream = await aiService.getChatStream(messages, null);
          for await (const chunk of continueStream) {
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              assistantContent += content;
              res.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
            }
          }
        } catch (error) {
          console.error('Tool execution error:', error);
          res.write(`data: ${JSON.stringify({ type: 'error', content: `工具执行错误: ${error.message}` })}\n\n`);
        }
      }

      // 保存助手回复
      ChatHistory.create({
        case_id: caseId || null,
        role: 'assistant',
        content: assistantContent,
        function_calls: toolCall ? JSON.stringify([toolCall]) : null
      });

      // 发送完成消息
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();

    } catch (error) {
      console.error('Chat service error:', error);
      res.write(`data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`);
      res.end();
    }
  }
};

