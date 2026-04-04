import { aiService } from './aiService.js';
import { functionCalling } from './functionCalling.js';
import { ChatHistory } from '../models/ChatHistory.js';
import { contextService } from './contextService.js';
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

智能引导策略：
- 根据案件完整度判断下一步最应该补充什么信息
- 对话中自然地引导用户补充关键缺失信息，不要一次问太多问题
- 在用户提供新信息后，及时确认并告知当前案件进度
- 当案件信息足够充分时，主动提示用户可以生成诉讼材料

重要规则：
- 每次只处理用户当前输入的内容，只创建一个案件
- 不要参考历史对话中提到的旧案件，不要创建多个案件
- 如果用户输入中只描述了一个案件，就只创建这一个案件
- 如果系统提供了「之前对话的摘要」，将其作为已知背景，确保对话的连续性
- 回复要专业、清晰、友好，主动引导用户完善信息。`;

export const chatService = {
  async handleStreamingChat(message, caseId, res) {
    try {
      const normalizedCaseId = caseId ? parseInt(caseId) : null;
      ChatHistory.create({
        case_id: normalizedCaseId,
        role: 'user',
        content: message
      });

      const messages = await contextService.buildMessagesForAI(
        SYSTEM_PROMPT,
        normalizedCaseId,
        message
      );

      res.write(`data: ${JSON.stringify({ type: 'start' })}\n\n`);

      let assistantContent = '';
      let toolCall = null;
      let toolCallBuffer = {};

      const stream = await aiService.getChatStream(messages, tools);

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.tool_calls) {
          for (const toolCallDelta of delta.tool_calls) {
            const index = toolCallDelta.index || 0;
            if (!toolCallBuffer[index]) {
              toolCallBuffer[index] = { index, id: toolCallDelta.id || '', name: '', arguments: '' };
            }
            if (toolCallDelta.function?.name) {
              toolCallBuffer[index].name = toolCallDelta.function.name;
            }
            if (toolCallDelta.function?.arguments) {
              toolCallBuffer[index].arguments += toolCallDelta.function.arguments;
            }
          }
        }

        const content = delta?.content || '';
        if (content) {
          assistantContent += content;
          res.write(`data: ${JSON.stringify({ type: 'content', content })}\n\n`);
        }
      }

      const toolCalls = Object.values(toolCallBuffer);
      if (toolCalls.length > 0) {
        toolCall = toolCalls[0];

        try {
          const args = JSON.parse(toolCall.arguments || '{}');
          res.write(`data: ${JSON.stringify({ type: 'tool_call', tool: toolCall.name, args })}\n\n`);

          const toolCallResult = await functionCalling.executeTool(toolCall.name, args, res);

          if (toolCallResult && toolCallResult.success === false) {
            const errorMsg = toolCallResult.message || '操作失败';
            res.write(`data: ${JSON.stringify({ type: 'error', content: `❌ ${errorMsg}` })}\n\n`);
          }

          messages.push({
            role: 'assistant',
            content: assistantContent || null,
            tool_calls: [{
              id: toolCall.id,
              type: 'function',
              function: { name: toolCall.name, arguments: toolCall.arguments }
            }]
          });

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(toolCallResult)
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
        } catch (error) {
          console.error('Tool execution error:', error);
          const errorMsg = error.message || '工具执行失败';
          res.write(`data: ${JSON.stringify({ type: 'error', content: `❌ 工具执行错误: ${errorMsg}` })}\n\n`);

          try {
            messages.push({
              role: 'assistant',
              content: assistantContent || null,
              tool_calls: [{
                id: toolCall.id,
                type: 'function',
                function: { name: toolCall.name, arguments: toolCall.arguments }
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

      ChatHistory.create({
        case_id: normalizedCaseId,
        role: 'assistant',
        content: assistantContent,
        function_calls: toolCall ? JSON.stringify([toolCall]) : null
      });

      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();

    } catch (error) {
      console.error('Chat service error:', error);
      res.write(`data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`);
      res.end();
    }
  }
};
