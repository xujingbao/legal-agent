import { aiService } from './aiService.js';
import { functionCalling } from './functionCalling.js';
import { ChatHistory } from '../models/ChatHistory.js';
import { Case } from '../models/Case.js';
import { UserProfile } from '../models/UserProfile.js';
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

重要规则：
- 每次只处理用户当前输入的内容，只创建一个案件
- 不要参考历史对话中提到的旧案件，不要创建多个案件
- 如果用户输入中只描述了一个案件，就只创建这一个案件
- 回复要专业、清晰、友好，主动引导用户完善信息。`;

export const chatService = {
  async handleStreamingChat(message, caseId, res) {
    try {
      // 保存用户消息，确保 caseId 正确传递
      const userMessage = {
        role: 'user',
        content: message
      };
      const normalizedCaseId = caseId ? parseInt(caseId) : null;
      ChatHistory.create({
        case_id: normalizedCaseId,
        role: 'user',
        content: message
      });

      // 构建消息历史
      const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
      
      // 加载用户个人信息作为上下文
      const userContext = UserProfile.getFormattedContext();
      if (userContext) {
        messages.push({
          role: 'system',
          content: userContext
        });
      }
      
      // 如果有案件ID，加载案件信息和该案件的历史对话
      if (normalizedCaseId) {
        const caseData = Case.getById(normalizedCaseId);
        if (caseData) {
          messages.push({
            role: 'system',
            content: `当前案件信息：${JSON.stringify(caseData, null, 2)}`
          });
        }

        // 只加载当前案件的对话历史，确保对话独立
        const history = ChatHistory.getByCaseId(normalizedCaseId, 20);
        history.forEach(h => {
          // 双重检查：确保只添加当前案件的历史消息
          if (h.case_id === normalizedCaseId) {
            messages.push({
              role: h.role,
              content: h.content
            });
          }
        });
      } else {
        // 没有案件ID时，是新对话，不加载任何历史消息
        // 确保每次新对话都是独立的，不会引用以前的内容
        // 添加系统提示，强调只处理当前输入
        messages.push({
          role: 'system',
          content: '重要提示：这是一个全新的对话。请只根据用户当前输入的内容创建案件，不要参考任何历史对话中的旧案件信息。每次只创建一个案件。'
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

          // 检查工具执行结果，如果失败则提前告知用户
          if (toolCallResult && toolCallResult.success === false) {
            const errorMsg = toolCallResult.message || '操作失败';
            res.write(`data: ${JSON.stringify({ type: 'error', content: `❌ ${errorMsg}` })}\n\n`);
            // 即使失败，也继续对话流程，让 AI 能够解释错误
          }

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
          const errorMsg = error.message || '工具执行失败';
          res.write(`data: ${JSON.stringify({ type: 'error', content: `❌ 工具执行错误: ${errorMsg}` })}\n\n`);
          
          // 即使出错，也尝试让 AI 解释错误
          try {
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
              content: JSON.stringify({ success: false, message: errorMsg })
            });
            
            assistantContent = '';
            const continueStream = await aiService.getChatStream(messages, null);
            for await (const chunk of continueStream) {
              const content = chunk.choices[0]?.delta?.content || '';
              if (content) {
                assistantContent += content;
                res.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
              }
            }
          } catch (innerError) {
            console.error('Failed to generate error explanation:', innerError);
          }
        }
      }

      // 保存助手回复，确保 caseId 正确传递
      ChatHistory.create({
        case_id: normalizedCaseId,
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

