import { config as dotenvConfig } from 'dotenv'
import { z } from 'zod'

dotenvConfig()

const envSchema = z.object({
	PAGESPEED_API_KEY: z.string().optional(),
	TELEGRAM_BOT_TOKEN: z.string().optional(),
	TELEGRAM_CHAT_ID: z.string().optional(),
	USER_AGENT: z.string().default('AuditMagnet/1.0'),
})

export const env = envSchema.parse(process.env)

export class ConfigManager {
	private static instance: ConfigManager

	private constructor(
		public readonly timeout: number = 30000,
		public readonly userAgent: string = env.USER_AGENT,
		public readonly pagespeed = {
			apiKey: env.PAGESPEED_API_KEY,
			endpoint: 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed',
		},
		public readonly telegram = {
			token: env.TELEGRAM_BOT_TOKEN,
			chatId: env.TELEGRAM_CHAT_ID,
		},
		public readonly reports = {
			directory: './reports',
		}
	) {}

	static getInstance(): ConfigManager {
		if (!ConfigManager.instance) {
			ConfigManager.instance = new ConfigManager()
		}
		return ConfigManager.instance
	}

	hasPageSpeedKey(): boolean {
		return !!this.pagespeed.apiKey
	}

	hasTelegram(): boolean {
		return !!(this.telegram.token && this.telegram.chatId)
	}
}

export const config = ConfigManager.getInstance()
