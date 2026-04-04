import OpenAI from 'openai';
import dotenv from 'dotenv';

// 确保环境变量已加载
dotenv.config();

// 延迟初始化 OpenAI 客户端
let openai = null;

/** Kimi k2.5 等模型不允许客户端覆盖 temperature 等采样参数，见 Moonshot API 文档。 */
function shouldOmitSamplingParams(modelId) {
  const m = String(modelId || '');
  return m.includes('kimi-k2.5');
}

function getOpenAIClient() {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set. Please create a .env file in the backend directory with your API key.');
    }
    openai = new OpenAI({
      baseURL: process.env.OPENAI_API_BASE || 'https://api.openai.com/v1',
      apiKey: apiKey
    });
  }
  return openai;
}

export const aiService = {
  async generateText(prompt, systemPrompt = '') {
    try {
      const client = getOpenAIClient();
      const messages = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      const model = process.env.OPENAI_MODEL || 'deepseek-chat';
      const payload = { model, messages };
      if (!shouldOmitSamplingParams(model)) {
        payload.temperature = 0.7;
      }
      const response = await client.chat.completions.create(payload);

      return response.choices[0].message.content;
    } catch (error) {
      console.error('AI service error:', error);
      throw new Error(`AI service error: ${error.message}`);
    }
  },

  async generateTextStream(prompt, onChunk, systemPrompt = '') {
    try {
      const client = getOpenAIClient();
      const messages = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      const model = process.env.OPENAI_MODEL || 'deepseek-chat';
      const streamPayload = { model, messages, stream: true };
      if (!shouldOmitSamplingParams(model)) {
        streamPayload.temperature = 0.7;
      }
      const stream = await client.chat.completions.create(streamPayload);

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          onChunk(content);
        }
      }
    } catch (error) {
      console.error('AI service stream error:', error);
      throw new Error(`AI service error: ${error.message}`);
    }
  },

  async getChatStream(messages, tools = null) {
    try {
      const client = getOpenAIClient();
      const model = process.env.OPENAI_MODEL || 'deepseek-chat';
      const options = {
        model,
        messages,
        stream: true
      };
      if (!shouldOmitSamplingParams(model)) {
        options.temperature = 0.7;
      }

      if (tools) {
        options.tools = tools;
        options.tool_choice = 'auto';
      }

      return await client.chat.completions.create(options);
    } catch (error) {
      console.error('AI get chat stream error:', error);
      throw new Error(`AI service error: ${error.message}`);
    }
  }
};

