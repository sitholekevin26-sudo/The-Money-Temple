import { createTool } from "@mastra/core/tools";
import { z } from "zod";

/**
 * Social Media Post Generator Tool
 * 
 * Generates formatted social media posts optimized for different platforms.
 * Handles character limits, hashtags, and platform-specific formatting.
 */

export const socialMediaPostTool = createTool({
  id: "social-media-post-tool",
  description: "Generates formatted social media posts optimized for specific platforms (Twitter/X, LinkedIn, Instagram). Use this to format content with appropriate character limits, hashtags, and styling for each platform.",
  
  inputSchema: z.object({
    platform: z.enum(['twitter', 'linkedin', 'instagram']).describe("Target social media platform: 'twitter', 'linkedin', or 'instagram'"),
    content: z.string().describe("The main content/message for the post"),
    hashtags: z.array(z.string()).optional().describe("Array of hashtags to include (without # symbol)"),
    callToAction: z.string().optional().describe("Optional call-to-action text"),
  }),
  
  outputSchema: z.object({
    platform: z.string(),
    formattedPost: z.string(),
    characterCount: z.number(),
    characterLimit: z.number(),
    withinLimit: z.boolean(),
    hashtags: z.array(z.string()),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [SocialMediaPostTool] Starting execution for platform:', { platform: context.platform });
    
    const { platform, content, hashtags = [], callToAction } = context;
    
    let formattedPost = '';
    let characterLimit = 0;
    
    // Platform-specific formatting
    switch (platform) {
      case 'twitter':
        characterLimit = 280;
        formattedPost = content;
        
        if (callToAction) {
          formattedPost += `\n\n${callToAction}`;
        }
        
        if (hashtags.length > 0) {
          const hashtagString = hashtags.map(tag => `#${tag}`).join(' ');
          formattedPost += `\n\n${hashtagString}`;
        }
        
        logger?.info('📝 [SocialMediaPostTool] Generated Twitter/X post');
        break;
        
      case 'linkedin':
        characterLimit = 3000;
        formattedPost = `${content}\n`;
        
        if (callToAction) {
          formattedPost += `\n${callToAction}\n`;
        }
        
        if (hashtags.length > 0) {
          const hashtagString = hashtags.map(tag => `#${tag}`).join(' ');
          formattedPost += `\n${hashtagString}`;
        }
        
        logger?.info('📝 [SocialMediaPostTool] Generated LinkedIn post');
        break;
        
      case 'instagram':
        characterLimit = 2200;
        formattedPost = content;
        
        if (callToAction) {
          formattedPost += `\n\n${callToAction}`;
        }
        
        if (hashtags.length > 0) {
          formattedPost += '\n\n';
          // Instagram works better with hashtags on separate lines
          const hashtagString = hashtags.map(tag => `#${tag}`).join(' ');
          formattedPost += hashtagString;
        }
        
        logger?.info('📝 [SocialMediaPostTool] Generated Instagram caption');
        break;
    }
    
    const characterCount = formattedPost.length;
    const withinLimit = characterCount <= characterLimit;
    
    if (!withinLimit) {
      logger?.warn('⚠️ [SocialMediaPostTool] Post exceeds character limit:', { 
        characterCount, 
        characterLimit,
        platform 
      });
    }
    
    logger?.info('✅ [SocialMediaPostTool] Completed successfully', { 
      platform, 
      characterCount, 
      withinLimit 
    });
    
    return {
      platform,
      formattedPost,
      characterCount,
      characterLimit,
      withinLimit,
      hashtags,
    };
  },
});
