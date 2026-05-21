import { ChatDeepSeek } from "@langchain/deepseek";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { HumanMessage } from "@langchain/core/messages";
import { createAgent } from "langchain";

// 1. 定义工具函数 (模拟书中第 65-66 页的 Handler)
// 使用 tool 包装器并定义 Zod 架构，以便 LLM 能够理解参数
const bookingTool = tool(
  async ({ request }) => {
    console.log("------------- 正在调用预订工具 (Booking Tool) -------------");
    return `已模拟为 '${request}' 执行预订操作。`;
  },
  {
    name: "booking_tool",
    description: "处理航班和酒店的预订请求。",
    schema: z.object({
      request: z.string().describe("用户的预订请求内容"),
    }),
  },
);

const infoTool = tool(
  async ({ request }) => {
    console.log("------------- 正在调用信息工具 (Info Tool) -------------");
    return `关于 '${request}' 的信息请求结果：已模拟检索到相关信息。`;
  },
  {
    name: "info_tool",
    description: "处理一般信息查询。",
    schema: z.object({
      request: z.string().describe("用户的问题或查询内容"),
    }),
  },
);

// 2. 配置模型 (参考书中使用的 Gemini 2.0 Flash)
const llm = new ChatDeepSeek({
  model: "deepseek-v4-flash",
  apiKey: process.env.DEEPSEEK_API_KEY!,
  temperature: 0,
  modelKwargs: {
    thinking: { type: "disabled" },
  },
});

async function main() {
  // 3. 定义代理指令 (参考第 66 页的 Coordinator 指令)
  const systemPrompt = `你是一个主协调员。你的唯一任务是分析用户的请求，并委派给合适的专家工具。
不要尝试直接回答用户。
- 对于任何与预订航班或酒店相关的请求，委派给 'booking_tool'。
- 对于所有其他一般信息问题，委派给 'info_tool'。`;

  // 4. 创建工具列表和代理
  const tools = [bookingTool, infoTool];
  const agent = createAgent({
    model: llm,
    tools,
    systemPrompt,
  });

  // 6. 运行测试用例 (参考第 68 页的测试)
  console.log("--- 运行协调代理示例 ---");

  const queries = ["帮我订一间巴黎的酒店。", "世界上最高的山是什么？", "查找下个月去东京的航班。"];

  for (const query of queries) {
    console.log(`\n用户请求: ${query}`);
    const result = await agent.invoke({
      messages: [new HumanMessage(query)],
    });

    const finalMessage = result.messages[result.messages.length - 1];
    const finalContent = finalMessage?.content;
    const output = typeof finalContent === "string" ? finalContent : JSON.stringify(finalContent);

    console.log(`代理最终回复: ${output}`);
  }
}

main().catch(console.error);
