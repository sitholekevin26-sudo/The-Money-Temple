import { createTool } from "@mastra/core/tools";
import { z } from "zod";

/**
 * Telegram Send Message Tool
 * 
 * Sends messages back to Telegram users via the Telegram HTTP API.
 * This tool is used by the workflow to respond to user messages.
 */

export const telegramSendTool = createTool({
  id: "telegram-send-tool",
  description: "Sends a message to a Telegram user or chat. Use this to respond to user messages on Telegram.",
  
  inputSchema: z.object({
    chatId: z.union([z.string(), z.number()]).describe("The Telegram chat ID to send the message to"),
    text: z.string().describe("The text message to send"),
    parseMode: z.enum(['Markdown', 'HTML', 'MarkdownV2']).optional().describe("Optional message formatting mode"),
  }),
  
  outputSchema: z.object({
    success: z.boolean(),
    messageId: z.number().optional(),
    error: z.string().optional(),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [TelegramSendTool] Starting execution', { chatId: context.chatId });
    
    const { chatId, text, parseMode } = context;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    
    if (!botToken) {
      logger?.error('❌ [TelegramSendTool] Missing TELEGRAM_BOT_TOKEN');
      return {
        success: false,
        error: 'TELEGRAM_BOT_TOKEN not configured',
      };
    }
    
    try {
      const telegramApiUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      
      const payload: any = {
        chat_id: chatId,
        text: text,
      };
      
      if (parseMode) {
        payload.parse_mode = parseMode;
      }
      
      logger?.info('📝 [TelegramSendTool] Sending message to Telegram API', { chatId, textLength: text.length });
      
      const response = await fetch(telegramApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      
      const data = await response.json();
      
      if (!response.ok || !data.ok) {
        logger?.error('❌ [TelegramSendTool] Telegram API error', { error: data });
        return {
          success: false,
          error: data.description || 'Failed to send message',
        };
      }
      
      logger?.info('✅ [TelegramSendTool] Message sent successfully', { messageId: data.result.message_id });
      
      return {
        success: true,
        messageId: data.result.message_id,
      };
    } catch (error) {
      logger?.error('❌ [TelegramSendTool] Error sending message', { error });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  },
});
