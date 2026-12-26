import { ChatGoogle } from "@langchain/google";
import { ChatCohere } from "@langchain/cohere";
import { ChatGroq } from "@langchain/groq";
import config from "../config/config.js";
import { HumanMessage } from "langchain"


export const geminiModel = new ChatGoogle({
    model: "gemini-flash-latest",
    apiKey: config.Google_API_KEY,
    reasoningEffort: "low",
    maxRetries: 1,
})

export const groqModel = new ChatGroq({
    model: "openai/gpt-oss-120b",
    apiKey: config.Groq_API_KEY,
    reasoningEffort: "low", 
    maxRetries: 1, 
})


export const cohereModel = new ChatCohere({
    model: "command-a-03-2025",
    apiKey: config.COHERE_API_KEY,
    maxRetries: 1,
})
