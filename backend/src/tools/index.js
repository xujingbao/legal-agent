export const tools = [
  {
    type: "function",
    function: {
      name: "create_case",
      description: "创建一个新的法律案件",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "案件标题" },
          case_type: { type: "string", description: "案件类型（如：债务纠纷、合同纠纷、刑事案件等）" },
          background: { type: "string", description: "案件背景描述" }
        },
        required: ["title", "background"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_case",
      description: "获取指定案件的详细信息",
      parameters: {
        type: "object",
        properties: {
          case_id: { type: "number", description: "案件ID" }
        },
        required: ["case_id"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "list_cases",
      description: "获取案件列表，支持筛选",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", description: "案件状态筛选（可选）" },
          case_type: { type: "string", description: "案件类型筛选（可选）" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_case_info",
      description: "更新案件信息，可以更新案件背景、当事人信息、案件经过、证据等",
      parameters: {
        type: "object",
        properties: {
          case_id: { type: "number", description: "案件ID" },
          field: { type: "string", description: "要更新的字段（background/parties_info/case_details/evidence_list等）" },
          value: { type: "string", description: "更新后的值" }
        },
        required: ["case_id", "field", "value"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "add_case_info",
      description: "向案件添加或补充信息（如添加当事人、添加证据、更新案件进展等）",
      parameters: {
        type: "object",
        properties: {
          case_id: { type: "number", description: "案件ID" },
          info_type: { 
            type: "string", 
            description: "信息类型。支持的值：'party'或'当事人'（添加当事人信息，content需为JSON格式）、'evidence'或'证据'（添加证据信息，content需为JSON格式）、'detail'或'案件进展'或'案件经过'（添加案件进展/经过，content为文本）",
            enum: ["party", "当事人", "当事人信息", "evidence", "证据", "证据信息", "detail", "案件经过", "案件进展", "案件详情"]
          },
          content: { type: "string", description: "要添加的内容。如果是party或evidence类型，需为JSON格式字符串；如果是detail类型，为普通文本" }
        },
        required: ["case_id", "info_type", "content"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "generate_document",
      description: "为指定案件生成诉讼材料（起诉书、答辩状、证据清单等）",
      parameters: {
        type: "object",
        properties: {
          case_id: { type: "number", description: "案件ID" },
          doc_type: { type: "string", description: "材料类型（起诉书/答辩状/证据清单/申请书等）" },
          target: { type: "string", description: "提交对象（法院/检察院）" },
          additional_requirements: { type: "string", description: "额外要求或说明（可选）" }
        },
        required: ["case_id", "doc_type"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "update_document",
      description: "更新已生成的诉讼材料",
      parameters: {
        type: "object",
        properties: {
          document_id: { type: "number", description: "材料ID" },
          content: { type: "string", description: "更新后的内容" }
        },
        required: ["document_id", "content"]
      }
    }
  }
];

