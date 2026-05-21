import { ChatDeepSeek } from "@langchain/deepseek";
import { BaseMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";

const llm = new ChatDeepSeek({
  model: "deepseek-v4-flash",
  apiKey: process.env.DEEPSEEK_API_KEY!,
  temperature: 0,
});

async function runReflectionLoop() {
  console.log("--- 开始 AI 代码生成与反思循环 ---");

  const taskPrompt = `
    Your task is to create a Python function named \`calculate_factorial\`.
    This function should do the following:
    1. Accept a single integer \`n\` as input.
    2. Calculate its factorial (n!).
    3. Include a clear docstring explaining what the function does.
    4. Handle edge cases: The factorial of 0 is 1.
    5. Handle invalid input: Raise a ValueError if the input is a negative number.
  `;

  const maxIterations = 3;
  let currentCode = "";
  let messageHistory: BaseMessage[] = [new HumanMessage(taskPrompt)];

  for (let i = 0; i < maxIterations; i++) {
    console.log(`\n${"=".repeat(25)} 反思循环：迭代 ${i + 1} ${"=".repeat(25)}`);

    // --- 步骤 1: 生成 / 完善阶段 ---
    if (i === 0) {
      console.log("\n>>> 阶段 1: 正在生成初始代码...");
      const response = await llm.invoke(messageHistory);
      currentCode = response.content as string;
    } else {
      console.log("\n>>> 阶段 1: 正在根据之前的评审意见完善代码...");
      // 指令模型根据历史中的反馈进行修改
      messageHistory.push(new HumanMessage("Please refine the code using the critiques provided."));
      const response = await llm.invoke(messageHistory);
      currentCode = response.content as string;
    }

    console.log(`\n--- 生成的代码 (v${i + 1}) ---\n${currentCode}`);
    messageHistory.push(new HumanMessage(currentCode));

    // --- 步骤 2: 反思阶段 ---
    console.log("\n>>> 阶段 2: 正在对生成的代码进行反思评审...");

    // 创建评审专用的提示词（模拟资深工程师角色）
    const reflectorPrompt = [
      new SystemMessage(`
        You are a senior software engineer and an expert in Python.
        Your role is to perform a meticulous code review.
        Critically evaluate the provided Python code based on the original task requirements.
        Look for bugs, style issues, missing edge cases, and areas for improvement.
        If the code is perfect and meets all requirements, respond with the single phrase 'CODE_IS_PERFECT'.
        Otherwise, provide a bulleted list of your critiques.
      `),
      new HumanMessage(`Original Task:\n${taskPrompt}\n\nCode to Review:\n${currentCode}`),
    ];

    const critiqueResponse = await llm.invoke(reflectorPrompt);
    const critique = critiqueResponse.content as string;

    // --- 步骤 3: 停止条件判断 ---
    if (critique.includes("CODE_IS_PERFECT")) {
      console.log("\n--- 评审结果 ---\n未发现进一步问题。代码已达标。");
      break;
    }

    console.log(`\n--- 评审建议 ---\n${critique}`);

    // 将评审意见加入历史，供下一次迭代使用
    messageHistory.push(new HumanMessage(`Critique of the previous code:\n${critique}`));
  }

  console.log(`\n${"=".repeat(30)} 最终结果 ${"=".repeat(30)}`);
  console.log("\n经过反思过程后的最终完善代码：\n");
  console.log(currentCode);
}

runReflectionLoop().catch(console.error);
