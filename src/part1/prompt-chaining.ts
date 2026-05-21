import { ChatDeepSeek } from "@langchain/deepseek";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { RunnableSequence } from "@langchain/core/runnables";

const llm = new ChatDeepSeek({
  model: "deepseek-v4-flash",
  apiKey: process.env.DEEPSEEK_API_KEY!,
  temperature: 0,
});

const promptExtract = ChatPromptTemplate.fromTemplate(
  "Extract the technical specifications from the following text:\n\n{text_input}",
);

const promptTransform = ChatPromptTemplate.fromTemplate(
  "Transform the following specifications into a JSON object with 'cpu', 'memory', and 'storage' as keys:\n\n{specifications}",
);

const extractionChain = promptExtract.pipe(llm).pipe(new StringOutputParser());

const fullChain = RunnableSequence.from([
  {
    specifications: extractionChain,
  },
  promptTransform,
  llm,
  new StringOutputParser(),
]);

const main = async () => {
  const inputText = "The new laptop model features a 3.5 GHz octa-core processor, 16GB of RAM, and a 1TB NVMe SSD.";

  const finalResult = await fullChain.invoke({ text_input: inputText });

  console.log("--- Final JSON Output ---");
  console.log(finalResult);
};

main();
