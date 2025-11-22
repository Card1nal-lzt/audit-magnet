import { BaseReporter } from './base.js'
import { FullAuditReport } from '../core/types.js'
import { config } from '../core/config.js'
import { logger } from '../core/logger.js'
import TelegramBot from 'node-telegram-bot-api'

export class TelegramReporter extends BaseReporter {
	private bot: TelegramBot | null = null

	constructor() {
		super()
		if (config.hasTelegram()) {
			this.bot = new TelegramBot(config.telegram.token!)
		}
	}

	async generate(report: FullAuditReport): Promise<void> {
		if (!this.bot || !config.telegram.chatId) {
			logger.warning('Telegram не настроен - уведомление пропущено')
			return
		}

		const message = this.formatMessage(report)

		try {
			await this.bot.sendMessage(config.telegram.chatId, message, {
				parse_mode: 'Markdown',
				disable_web_page_preview: true,
			})
			logger.success('Telegram уведомление отправлено')
		} catch (error) {
			logger.error('Не удалось отправить Telegram уведомление', error as Error)
		}
	}

	private formatMessage(report: FullAuditReport): string {
		const criticalIssues = report.audits.flatMap(a =>
			a.issues.filter(i => i.severity === 'critical')
		)

		const emoji =
			report.overallScore >= 80 ? '✅' : report.overallScore >= 60 ? '⚠️' : '❌'

		let message = `${emoji} *Аудит сайта завершен*\n\n`
		message += `🌐 *URL:* ${report.url}\n`
		message += `📊 *Оценка:* ${report.overallScore}/100 (${report.grade})\n`
		message += `📅 *Дата:* ${new Date(report.timestamp).toLocaleString(
			'ru-RU'
		)}\n\n`

		message += `*Сводка:*\n`
		message += `🔴 Критических проблем: ${report.summary.critical}\n`
		message += `🟡 Предупреждений: ${report.summary.warnings}\n`
		message += `🟢 Пройдено: ${report.summary.passed}\n\n`

		if (criticalIssues.length > 0) {
			message += `*Топ критических проблем:*\n`
			criticalIssues.slice(0, 5).forEach((issue, i) => {
				message += `${i + 1}. ${issue.message}\n`
			})
			message += '\n'
		}

		message += `*Детализация аудита:*\n`
		report.audits.forEach(audit => {
			const icon =
				audit.status === 'pass'
					? '✅'
					: audit.status === 'warning'
					? '⚠️'
					: '❌'
			message += `${icon} ${audit.name}: ${audit.score}/${audit.maxScore}\n`
		})

		return message
	}
}
