import { createStep, createWorkflow } from "../inngest";
import { z } from "zod";
import { socialMediaAgent } from "../agents/socialMediaAgent";

/**
 * Social Media Manager Workflow
 * 
 * This workflow handles incoming Telegram messages and generates AI-powered
 * social media content about investments and business topics.
 * 
 * Architecture:
 * - Step 1: Use the Social Media Manager Agent to generate content
 * - Step 2: Send the generated content back to Telegram
 */

/**
 * Step 1: Use Agent
 * 
 * Receives the message from Telegram and uses the Social Media Manager Agent
 * to generate appropriate social media content. The agent decides which tools
 * to use (market data, post formatting) based on the user's request.
 */
const useAgentStep = createStep({
  id: "use-agent",
  description: "Uses the Social Media Manager Agent to process the user's request and generate content",
  
  inputSchema: z.object({
    message: z.string().describe("The message text from Telegram"),
    threadId: z.string().describe("Thread ID for conversation memory"),
    chatId: z.union([z.string(), z.number()]).describe("Telegram chat ID"),
  }),
  
  outputSchema: z.object({
    response: z.string().describe("The agent's generated response"),
    chatId: z.union([z.string(), z.number()]).describe("Telegram chat ID"),
  }),
  
  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🚀 [UseAgentStep] Starting agent generation', { 
      messageLength: inputData.message.length,
      threadId: inputData.threadId 
    });
    
    try {
      // Call the agent to generate content
      // The agent will decide whether to use market data tools, formatting tools, etc.
      const { text } = await socialMediaAgent.generate([
        { role: "user", content: inputData.message }
      ], {
        resourceId: "telegram-bot",
        threadId: inputData.threadId,
        maxSteps: 5, // Allow up to 5 tool usage steps
      });
      
      logger?.info('✅ [UseAgentStep] Agent generation completed', { 
        responseLength: text.length 
      });
      
      return {
        response: text,
        chatId: inputData.chatId,
      };
    } catch (error) {
      logger?.error('❌ [UseAgentStep] Error during agent generation', { error });
      
      // Return a friendly error message to the user
      return {
        response: "I apologize, but I encountered an error while processing your request. Please try again or rephrase your question.",
        chatId: inputData.chatId,
      };
    }
  },
});

/**
 * Step 2: Send Reply
 * 
 * Sends the agent's response back to the Telegram user.
 */
const sendReplyStep = createStep({
  id: "send-reply",
  description: "Sends the agent's response back to Telegram",
  
  inputSchema: z.object({
    response: z.string().describe("The response to send"),
    chatId: z.union([z.string(), z.number()]).describe("Telegram chat ID"),
  }),
  
  outputSchema: z.object({
    sent: z.boolean(),
    messageId: z.number().optional(),
  }),
  
  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('📤 [SendReplyStep] Sending response to Telegram', { 
      chatId: inputData.chatId,
      responseLength: inputData.response.length 
    });
    
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    
    if (!botToken) {
      logger?.error('❌ [SendReplyStep] Missing TELEGRAM_BOT_TOKEN');
      return {
        sent: false,
      };
    }
    
    try {
      const telegramApiUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      
      const response = await fetch(telegramApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chat_id: inputData.chatId,
          text: inputData.response,
          parse_mode: 'Markdown',
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok || !data.ok) {
        logger?.error('❌ [SendReplyStep] Telegram API error', { error: data });
        return {
          sent: false,
        };
      }
      
      logger?.info('✅ [SendReplyStep] Message sent successfully', { 
        messageId: data.result.message_id 
      });
      
      return {
        sent: true,
        messageId: data.result.message_id,
      };
    } catch (error) {
      logger?.error('❌ [SendReplyStep] Error sending message', { error });
      return {
        sent: false,
      };
    }
  },
});

/**
 * Create and export the workflow
 * 
 * This workflow has exactly 2 steps as required:
 * 1. Use the agent to generate content
 * 2. Send the response to Telegram
 */
export const socialMediaWorkflow = createWorkflow({
  id: "social-media-workflow",
  description: "AI-powered social media content generator for Telegram",
  
  inputSchema: z.object({
    message: z.string().describe("The message from Telegram"),
    threadId: z.string().describe("Thread ID for conversation memory"),
    chatId: z.union([z.string(), z.number()]).describe("Telegram chat ID"),
  }),
  
  outputSchema: z.object({
    sent: z.boolean(),
    messageId: z.number().optional(),
  }),
})
  .then(useAgentStep)
  .then(sendReplyStep)
  .commit();
