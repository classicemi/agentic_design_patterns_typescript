import { ChatDeepSeek } from "@langchain/deepseek";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableBranch, RunnableSequence, RunnablePassthrough } from "@langchain/core/runnables";

const llm = new ChatDeepSeek({
  model: "deepseek-v4-flash",
  apiKey: process.env.DEEPSEEK_API_KEY!,
  temperature: 0,
});

const bookingHandler = async (input: { request: string }) => {
  console.log("\n--- 正在委派给预订处理器 (BOOKING HANDLER) ---");
  return `预订处理器已处理请求: '${input.request}'。结果: 模拟预订操作。`;
};

const infoHandler = async (input: { request: string }) => {
  console.log("\n--- 正在委派给信息处理器 (INFO HANDLER) ---");
  return `信息处理器已处理请求: '${input.request}'。结果: 模拟信息检索。`;
};

const unclearHandler = async (input: { request: string }) => {
  console.log("\n--- 正在处理模糊请求 ---");
  return `协调器无法委派请求: '${input.request}'。请进一步说明。`;
};

const coordinatorRouterPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `分析用户请求并确定应由哪个专家处理器处理。
- 如果请求与预订航班或酒店有关，输出 'booker'。
- 对于所有其他一般信息问题，输出 'info'。
- 如果请求不清楚或不属于上述类别，输出 'unclear'。
仅输出一个词: 'booker'、'info' 或 'unclear'。`,
  ],
  ["human", "{request}"],
]);

const coordinatorRouterChain = coordinatorRouterPrompt.pipe(llm).pipe(new StringOutputParser());

const delegationBranch = RunnableBranch.from([
  [
    (x: any) => {
      console.log(x);
      return x.decision.trim() === "booker";
    },
    RunnableSequence.from([(x) => ({ request: x.request.request }), bookingHandler]),
  ],
  [
    (x: any) => x.decision.trim() === "info",
    RunnableSequence.from([(x) => ({ request: x.request.request }), infoHandler]),
  ],
  RunnableSequence.from([(x) => ({ request: x.request.request }), unclearHandler]),
]);

const coordinatorAgent = RunnableSequence.from([
  {
    decision: coordinatorRouterChain,
    request: new RunnablePassthrough(),
  },
  delegationBranch,
]);

async function main() {
  console.log("--- 运行预订请求 ---");
  const resultA = await coordinatorAgent.invoke({ request: "帮我订一张去伦敦的机票。" });
  console.log(`最终结果 A: ${resultA}`);
}

main();
