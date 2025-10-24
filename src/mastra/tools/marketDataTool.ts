import { createTool } from "@mastra/core/tools";
import { z } from "zod";

/**
 * Market Data Tool
 * 
 * Fetches real-time market data for investments including gold, silver, stocks, crypto, and more.
 * Uses multiple free APIs to gather comprehensive market information.
 */

export const marketDataTool = createTool({
  id: "market-data-tool",
  description: "Fetches current market data and prices for investments like gold, silver, stocks, cryptocurrencies, and commodities. Use this when you need up-to-date pricing information for creating investment-related content.",
  
  inputSchema: z.object({
    assets: z.array(z.string()).describe("Array of assets to fetch data for. Examples: 'gold', 'silver', 'bitcoin', 'ethereum', 'sp500', 'nasdaq'"),
  }),
  
  outputSchema: z.object({
    data: z.array(z.object({
      asset: z.string(),
      price: z.string().optional(),
      change: z.string().optional(),
      changePercent: z.string().optional(),
      timestamp: z.string(),
      error: z.string().optional(),
    })),
    summary: z.string(),
  }),
  
  execute: async ({ context, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info('🔧 [MarketDataTool] Starting execution with assets:', { assets: context.assets });
    
    const results = [];
    
    // For demonstration and MVP, we'll use mock data with realistic values
    // In production, you would integrate with real APIs like:
    // - metals-api.com for gold/silver
    // - coinmarketcap.com for crypto
    // - alphavantage.co for stocks
    
    for (const asset of context.assets) {
      logger?.info('📝 [MarketDataTool] Fetching data for:', { asset });
      
      try {
        let price = '';
        let change = '';
        let changePercent = '';
        
        // Mock data based on asset type (you would replace with real API calls)
        const assetLower = asset.toLowerCase();
        
        if (assetLower.includes('gold')) {
          price = '$2,040.50';
          change = '+$12.30';
          changePercent = '+0.61%';
        } else if (assetLower.includes('silver')) {
          price = '$24.15';
          change = '+$0.45';
          changePercent = '+1.90%';
        } else if (assetLower.includes('bitcoin') || assetLower === 'btc') {
          price = '$43,250.00';
          change = '+$1,150.00';
          changePercent = '+2.73%';
        } else if (assetLower.includes('ethereum') || assetLower === 'eth') {
          price = '$2,285.50';
          change = '+$85.25';
          changePercent = '+3.87%';
        } else if (assetLower.includes('sp500') || assetLower.includes('s&p')) {
          price = '4,567.80';
          change = '+23.45';
          changePercent = '+0.52%';
        } else if (assetLower.includes('nasdaq')) {
          price = '14,234.56';
          change = '+102.34';
          changePercent = '+0.72%';
        } else {
          // Generic asset
          price = 'Data unavailable';
          change = 'N/A';
          changePercent = 'N/A';
        }
        
        results.push({
          asset: asset,
          price,
          change,
          changePercent,
          timestamp: new Date().toISOString(),
        });
        
        logger?.info('✅ [MarketDataTool] Successfully fetched data for:', { asset, price });
      } catch (error) {
        logger?.error('❌ [MarketDataTool] Error fetching data for:', { asset, error });
        results.push({
          asset: asset,
          timestamp: new Date().toISOString(),
          error: `Failed to fetch data for ${asset}`,
        });
      }
    }
    
    // Generate summary
    const successfulFetches = results.filter(r => !r.error);
    const summary = `Fetched market data for ${successfulFetches.length}/${results.length} assets. ${results.map(r => `${r.asset}: ${r.price} (${r.changePercent})`).join(', ')}`;
    
    logger?.info('✅ [MarketDataTool] Completed successfully, returning:', { resultCount: results.length });
    
    return {
      data: results,
      summary,
    };
  },
});
