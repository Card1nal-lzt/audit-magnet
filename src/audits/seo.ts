import { BaseAudit } from './base.js'
import { AuditConfig, AuditResult } from '../core/types.js'
import { HttpClient } from '../utils/http.js'
import * as cheerio from 'cheerio'

export class SEOAudit extends BaseAudit {
	name = 'SEO Основы'
	maxScore = 25

	async run(config: AuditConfig): Promise<AuditResult> {
		const issues: AuditResult['issues'] = []
		let score = this.maxScore

		try {
			const response = await HttpClient.fetch(config.url)
			const $ = cheerio.load(response.data)

			const title = $('title').text().trim()
			if (!title) {
				score -= 5
				issues.push({
					severity: 'critical',
					message: 'Отсутствует тег <title>',
					recommendation: 'Добавьте описательный title (50-60 символов)',
				})
			} else if (title.length < 30 || title.length > 60) {
				score -= 2
				issues.push({
					severity: 'warning',
					message: `Длина title ${title.length} символов (рекомендуется: 50-60)`,
					recommendation: 'Оптимизируйте длину title для поисковых систем',
				})
			}

			const metaDesc = $('meta[name="description"]').attr('content')?.trim()
			if (!metaDesc) {
				score -= 5
				issues.push({
					severity: 'critical',
					message: 'Отсутствует meta description',
					recommendation: 'Добавьте meta description (150-160 символов)',
				})
			} else if (metaDesc.length < 120 || metaDesc.length > 160) {
				score -= 2
				issues.push({
					severity: 'warning',
					message: `Длина meta description ${metaDesc.length} символов (рекомендуется: 150-160)`,
				})
			}

			const h1Tags = $('h1')
			if (h1Tags.length === 0) {
				score -= 5
				issues.push({
					severity: 'critical',
					message: 'Отсутствует тег <h1>',
					recommendation: 'Добавьте ровно один H1 с основным ключевым словом',
				})
			} else if (h1Tags.length > 1) {
				score -= 3
				issues.push({
					severity: 'warning',
					message: `Найдено несколько H1 тегов (${h1Tags.length})`,
					recommendation: 'Используйте только один H1 на странице',
				})
			}

			const imagesWithoutAlt = $('img:not([alt])').length
			const totalImages = $('img').length

			if (totalImages > 0 && imagesWithoutAlt > 0) {
				const percentage = Math.round((imagesWithoutAlt / totalImages) * 100)
				score -= Math.min(5, Math.ceil(percentage / 20))
				issues.push({
					severity: percentage > 50 ? 'critical' : 'warning',
					message: `У ${imagesWithoutAlt} из ${totalImages} изображений отсутствует alt (${percentage}%)`,
					recommendation:
						'Добавьте описательный alt текст ко всем изображениям',
				})
			}

			const canonical = $('link[rel="canonical"]').attr('href')
			if (!canonical) {
				score -= 3
				issues.push({
					severity: 'warning',
					message: 'Отсутствует canonical URL',
					recommendation:
						'Добавьте canonical ссылку для предотвращения дублирования контента',
				})
			}

			return this.createResult(Math.max(0, score), issues, {
				title: title || null,
				metaDescription: metaDesc || null,
				h1Count: h1Tags.length,
				imagesWithoutAlt,
				totalImages,
				hasCanonical: !!canonical,
			})
		} catch (error) {
			issues.push({
				severity: 'critical',
				message: `SEO проверка не удалась: ${
					error instanceof Error ? error.message : 'Неизвестная ошибка'
				}`,
			})
			return this.createResult(0, issues)
		}
	}
}
