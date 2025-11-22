import { BaseAudit } from './base.js'
import { AuditConfig, AuditResult } from '../core/types.js'
import { HttpClient } from '../utils/http.js'
import * as cheerio from 'cheerio'
import axios from 'axios'

export class LinksAudit extends BaseAudit {
	name = 'Битые ссылки'
	maxScore = 10

	async run(config: AuditConfig): Promise<AuditResult> {
		const issues: AuditResult['issues'] = []
		let score = this.maxScore

		try {
			const response = await HttpClient.fetch(config.url)
			const $ = cheerio.load(response.data)
			const baseUrl = new URL(config.url)

			const links: string[] = []
			$('a[href]').each((_, el) => {
				const href = $(el).attr('href')
				if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
					try {
						const absoluteUrl = new URL(href, baseUrl.origin).href
						if (links.length < 20) {
							links.push(absoluteUrl)
						}
					} catch {}
				}
			})

			const brokenLinks: string[] = []

			await Promise.all(
				links.map(async link => {
					try {
						const response = await axios.head(link, {
							timeout: 5000,
							maxRedirects: 3,
							validateStatus: status => status < 500,
						})

						if (response.status === 404) {
							brokenLinks.push(link)
						}
					} catch {
						brokenLinks.push(link)
					}
				})
			)

			if (brokenLinks.length > 0) {
				const percentage = (brokenLinks.length / links.length) * 100
				score -= Math.min(this.maxScore, Math.ceil(percentage / 10))

				issues.push({
					severity: brokenLinks.length > 3 ? 'critical' : 'warning',
					message: `Найдено битых ссылок: ${brokenLinks.length}`,
					recommendation:
						'Исправьте или удалите битые ссылки: ' +
						brokenLinks.slice(0, 3).join(', '),
				})
			}

			return this.createResult(Math.max(0, score), issues, {
				totalLinks: links.length,
				brokenLinks: brokenLinks.length,
				checkedLinks: links.slice(0, 20),
			})
		} catch (error) {
			issues.push({
				severity: 'warning',
				message: `Проверка ссылок не удалась: ${
					error instanceof Error ? error.message : 'Неизвестная ошибка'
				}`,
			})
			return this.createResult(0, issues)
		}
	}
}
