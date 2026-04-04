import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000
});

export default {
  // 流式对话接口（SSE）
  streamChat(data, onMessage, onError, onComplete) {
    const url = '/api/chat'
    const abortController = new AbortController()
    let reader = null
    let isAborted = false
    
    // 取消函数
    const cancel = () => {
      isAborted = true
      abortController.abort()
      if (reader) {
        reader.cancel().catch(() => {})
      }
    }
    
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data),
      signal: abortController.signal
    }).then(response => {
      // 处理 HTTP 错误状态码
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('登录已过期，请重新登录')
        }
        throw new Error(`请求失败 (${response.status}): ${response.statusText}`)
      }
      
      reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      
      function readStream() {
        if (isAborted) return
        
        reader.read().then(({ done, value }) => {
          if (done) {
            onComplete?.()
            return
          }
          
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''
          
          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed?.startsWith('data:')) continue
            
            try {
              const jsonStr = trimmed.startsWith('data: ') ? trimmed.slice(6) : trimmed.slice(5)
              if (jsonStr === '[DONE]' || !jsonStr) continue
              
              const json = JSON.parse(jsonStr)
              
              // 处理我们的 SSE 格式：{ type: 'content', content: '...' }
              if (json.type === 'content' && json.content && onMessage) {
                onMessage(json.content)
              } else if (json.type === 'error' && onError) {
                onError(new Error(json.content || '未知错误'))
              } else if (json.type === 'done') {
                // done 事件在流结束时由后端发送，这里不需要特殊处理
              }
            } catch {
              // 忽略解析错误（可能是非 JSON 数据）
            }
          }
          
          readStream()
        }).catch(error => {
          if (error.name !== 'AbortError' && onError) {
            onError(error)
          }
        })
      }
      
      readStream()
    }).catch(error => {
      if (error.name !== 'AbortError' && onError) {
        onError(error)
      }
    })
    
    return cancel
  },

  // 对话接口（保留兼容性）
  async sendMessage(message, caseId = null) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message, caseId })
    });

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    return response;
  },

  // 案件相关
  async getCases(filters = {}) {
    const { data } = await api.get('/cases', { params: filters });
    return data;
  },

  async getCase(id) {
    const { data } = await api.get(`/cases/${id}`);
    return data;
  },

  async getCaseHistory(id) {
    const { data } = await api.get(`/cases/${id}/history`);
    return data;
  },

  async getCaseDocuments(id) {
    const { data } = await api.get(`/cases/${id}/documents`);
    return data;
  },

  async getCaseUpdates(id, limit = 50) {
    const { data } = await api.get(`/cases/${id}/updates`, { params: { limit } });
    return data;
  },

  async getCaseCompleteness(id) {
    const { data } = await api.get(`/cases/${id}/completeness`);
    return data;
  },

  async deleteCase(id) {
    const { data } = await api.delete(`/cases/${id}`);
    return data;
  },

  async closeCase(id) {
    const { data } = await api.patch(`/cases/${id}/close`);
    return data;
  },

  // 材料相关
  async getDocument(id) {
    const { data } = await api.get(`/documents/${id}`);
    return data;
  },

  // 个人信息相关
  async getProfile() {
    const { data } = await api.get('/profile');
    return data;
  },

  async getProfileCategory(category) {
    const { data } = await api.get(`/profile/${category}`);
    return data;
  },

  async updateProfile(profile) {
    const { data } = await api.put('/profile', { profile });
    return data;
  },

  async updateProfileField(category, field, value) {
    const { data } = await api.put(`/profile/${category}/${field}`, { value });
    return data;
  }
};

