import { BaseAudit } from './base.js'
import { AuditConfig, AuditResult } from '../core/types.js'
import { config } from '../core/config.js'
import axios from 'axios'

export class PageSpeedAudit extends BaseAudit {
	name = 'Производительность (PageSpeed)'
	maxScore = 20

	async run(auditConfig: AuditConfig): Promise<AuditResult> {
		const issues: AuditResult['issues'] = []
		let score = this.maxScore

		if (!config.hasPageSpeedKey()) {
			issues.push({
				severity: 'warning',
				message: 'API ключ PageSpeed не настроен - проверка пропущена',
				recommendation: 'Добавьте PAGESPEED_API_KEY в файл .env',
			})
			return this.createResult(0, issues)
		}

		try {
			const url = `${config.pagespeed.endpoint}?url=${encodeURIComponent(
				auditConfig.url
			)}&key=${config.pagespeed.apiKey}&strategy=mobile`

			const response = await axios.get(url, { timeout: 60000 })
			const data = response.data

			const performanceScore =
				data.lighthouseResult?.categories?.performance?.score ?? 0
			const scorePercentage = performanceScore * 100

			score = Math.round((scorePercentage / 100) * this.maxScore)

			if (scorePercentage < 50) {
				issues.push({
					severity: 'critical',
					message: `Очень низкая производительность: ${scorePercentage.toFixed(
						0
					)}/100`,
					recommendation:
						'Необходима критическая оптимизация производительности',
				})
			} else if (scorePercentage < 70) {
				issues.push({
					severity: 'warning',
					message: `Производительность ниже среднего: ${scorePercentage.toFixed(
						0
					)}/100`,
					recommendation:
						'Оптимизируйте изображения, минифицируйте CSS/JS, включите кэширование',
				})
			}

			const metrics = data.lighthouseResult?.audits
			const fcp = metrics?.['first-contentful-paint']?.numericValue
			const lcp = metrics?.['largest-contentful-paint']?.numericValue
			const cls = metrics?.['cumulative-layout-shift']?.numericValue

			if (lcp && lcp > 2500) {
				issues.push({
					severity: 'warning',
					message: `Медленная загрузка контента: ${(lcp / 1000).toFixed(2)}с`,
					recommendation:
						'Оптимизируйте время ответа сервера и загрузку ресурсов',
				})
			}

			if (cls && cls > 0.1) {
				issues.push({
					severity: 'warning',
					message: `Высокое смещение макета: ${cls.toFixed(3)}`,
					recommendation:
						'Добавьте width/height к изображениям и зарезервируйте место для рекламы',
				})
			}

			return this.createResult(score, issues, {
				performanceScore: scorePercentage,
				fcp: fcp ? `${(fcp / 1000).toFixed(2)}с` : null,
				lcp: lcp ? `${(lcp / 1000).toFixed(2)}с` : null,
				cls: cls?.toFixed(3) ?? null,
			})
		} catch (error) {
			issues.push({
				severity: 'warning',
				message: `Проверка PageSpeed не удалась: ${
					error instanceof Error ? error.message : 'Неизвестная ошибка'
				}`,
				recommendation: 'Проверьте API ключ и интернет-соединение',
			})
			return this.createResult(0, issues)
		}
	}
}
