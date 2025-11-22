import { BaseAudit } from './base.js'
import { AuditConfig, AuditResult } from '../core/types.js'
import { HttpClient } from '../utils/http.js'

export class AvailabilityAudit extends BaseAudit {
	name = 'Доступность'
	maxScore = 20

	async run(config: AuditConfig): Promise<AuditResult> {
		const issues: AuditResult['issues'] = []
		let score = this.maxScore

		try {
			const startTime = Date.now()
			const response = await HttpClient.fetch(config.url)
			const responseTime = Date.now() - startTime

			if (response.status !== 200) {
				score -= 10
				issues.push({
					severity: 'critical',
					message: `Сайт вернул статус ${response.status}`,
					recommendation:
						'Убедитесь, что сайт доступен и возвращает статус 200 OK',
				})
			}

			if (responseTime > 3000) {
				score -= 5
				issues.push({
					severity: 'warning',
					message: `Медленное время ответа: ${responseTime}мс`,
					recommendation: 'Оптимизируйте время ответа сервера (цель: <1000мс)',
				})
			}

			if (responseTime > 5000) {
				score -= 5
				issues.push({
					severity: 'critical',
					message: `Критически медленное время ответа: ${responseTime}мс`,
				})
			}

			return this.createResult(Math.max(0, score), issues, {
				status: response.status,
				responseTime,
			})
		} catch (error) {
			issues.push({
				severity: 'critical',
				message: `Сайт недоступен: ${
					error instanceof Error ? error.message : 'Неизвестная ошибка'
				}`,
				recommendation:
					'Проверьте DNS настройки, статус сервера и правила файрвола',
			})

			return this.createResult(0, issues)
		}
	}
}
