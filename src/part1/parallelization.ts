import { ChatDeepSeek } from "@langchain/deepseek";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableParallel, RunnableSequence, RunnablePassthrough } from "@langchain/core/runnables";

const llm = new ChatDeepSeek({
  model: "deepseek-v4-flash",
  apiKey: process.env.DEEPSEEK_API_KEY!,
  temperature: 0,
});

const summarizeChain = ChatPromptTemplate.fromMessages([
  ["system", "Summarize the following topic concisely:"],
  ["human", "{topic}"],
])
  .pipe(llm)
  .pipe(new StringOutputParser());

const questionsChain = ChatPromptTemplate.fromMessages([
  ["system", "Generate three interesting questions about the following topic:"],
  ["human", "{topic}"],
])
  .pipe(llm)
  .pipe(new StringOutputParser());

const termsChain = ChatPromptTemplate.fromMessages([
  ["system", "Identify 5-10 key terms from the following topic, separated by commas:"],
  ["human", "{topic}"],
])
  .pipe(llm)
  .pipe(new StringOutputParser());

const mapChain = RunnableParallel.from({
  summary: summarizeChain,
  questions: questionsChain,
  key_terms: termsChain,
  topic: new RunnablePassthrough(),
});

const synthesisPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `Based on the following information:
  Summary: {summary}
  Related Questions: {questions}
  Key Terms: {key_terms}
  Synthesize a comprehensive answer.`,
  ],
  ["human", "Original topic: {topic}"],
]);

const fullParallelChain = RunnableSequence.from([mapChain, synthesisPrompt, llm, new StringOutputParser()]);

async function main() {
  const testTopic = "The history of space exploration";
  console.log(`\n--- 正在为主题运行并行示例: '${testTopic}' ---`);

  try {
    const response = await fullParallelChain.invoke({ topic: testTopic });
    console.log("\n--- 最终汇总结果 ---");
    console.log(response);
  } catch (error) {
    console.error("\n链执行过程中发生错误:", error);
  }
}

main();
