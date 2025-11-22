import { BaseAudit } from './base.js'
import { AuditConfig, AuditResult } from '../core/types.js'
import puppeteer, { Browser } from 'puppeteer'

export class MobileAudit extends BaseAudit {
	name = 'Мобильная адаптивность'
	maxScore = 10

	async run(config: AuditConfig): Promise<AuditResult> {
		const issues: AuditResult['issues'] = []
		let score = this.maxScore
		let browser: Browser | undefined

		try {
			browser = await puppeteer.launch({
				headless: 'new',
				args: [
					'--no-sandbox',
					'--disable-setuid-sandbox',
					'--disable-dev-shm-usage',
					'--disable-gpu',
					'--disable-web-security',
					'--disable-features=VizDisplayCompositor',
				],
				timeout: 30000,
			})

			const page = await browser.newPage()

			await page.setViewport({
				width: 375,
				height: 812,
				isMobile: true,
			})

			await page.setUserAgent(
				'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1'
			)

			try {
				await page.goto(config.url, {
					waitUntil: ['domcontentloaded', 'networkidle0'],
					timeout: config.timeout || 30000,
				})
			} catch (navigationError) {
				await page.goto(config.url, {
					waitUntil: 'domcontentloaded',
					timeout: config.timeout || 30000,
				})
			}

			await page.waitForNetworkIdle({ idleTime: 500 })

			const hasViewportMeta = await page.evaluate(() => {
				const viewportMeta = document.querySelector('meta[name="viewport"]')
				return !!viewportMeta
			})

			if (!hasViewportMeta) {
				score -= 5
				issues.push({
					severity: 'critical',
					message: 'Отсутствует meta viewport тег',
					recommendation:
						'Добавьте <meta name="viewport" content="width=device-width, initial-scale=1"> в <head>',
				})
			} else {
				const viewportContent = await page.evaluate(() => {
					const meta = document.querySelector('meta[name="viewport"]')
					return meta ? meta.getAttribute('content') : ''
				})

				if (!viewportContent?.includes('width=device-width')) {
					score -= 2
					issues.push({
						severity: 'warning',
						message: 'Viewport тег не оптимизирован для мобильных устройств',
						recommendation:
							'Используйте content="width=device-width, initial-scale=1"',
					})
				}
			}

			const hasHorizontalScroll = await page.evaluate(() => {
				return document.documentElement.scrollWidth > window.innerWidth
			})

			if (hasHorizontalScroll) {
				score -= 3
				issues.push({
					severity: 'warning',
					message:
						'Обнаружена горизонтальная прокрутка на мобильном устройстве',
					recommendation:
						'Убедитесь, что все элементы помещаются в ширину экрана 375px',
				})
			}

			const textSizeIssues = await page.evaluate(() => {
				const elements = document.querySelectorAll(
					'p, span, a, li, div, h1, h2, h3, h4, h5, h6'
				)
				const issues: Array<{ element: string; fontSize: string }> = []

				elements.forEach(el => {
					const style = window.getComputedStyle(el)
					const fontSize = parseFloat(style.fontSize)
					const isVisible =
						style.display !== 'none' &&
						style.visibility !== 'hidden' &&
						el.getBoundingClientRect().width > 0

					if (isVisible && fontSize > 0 && fontSize < 12) {
						issues.push({
							element: el.tagName.toLowerCase(),
							fontSize: style.fontSize,
						})
					}
				})

				return issues
			})

			if (textSizeIssues.length > 5) {
				score -= 2
				issues.push({
					severity: 'warning',
					message: `Обнаружено ${textSizeIssues.length} элементов с мелким текстом (<12px)`,
					recommendation:
						'Используйте минимальный размер шрифта 14px для мобильных устройств',
				})
			}

			const tapTargets = await page.evaluate(() => {
				const interactiveElements = document.querySelectorAll(
					'a, button, [onclick], input, select, textarea'
				)
				const smallTargets: string[] = []

				interactiveElements.forEach(el => {
					const rect = el.getBoundingClientRect()
					const minSize = 44

					if (rect.width < minSize || rect.height < minSize) {
						const className = el.className ? '.' + el.className : ''
						smallTargets.push(el.tagName.toLowerCase() + className)
					}
				})

				return smallTargets
			})

			if (tapTargets.length > 3) {
				score -= 1
				issues.push({
					severity: 'info',
					message:
						'Некоторые интерактивные элементы слишком малы для удобного тапа',
					recommendation:
						'Увеличьте размер кликабельных элементов до минимум 44x44px',
				})
			}

			return this.createResult(Math.max(0, score), issues, {
				hasViewportMeta,
				hasHorizontalScroll,
				smallTextElements: textSizeIssues.length,
				smallTapTargets: tapTargets.length,
			})
		} catch (error) {
			console.error('Mobile audit error:', error)

			issues.push({
				severity: 'warning',
				message: `Проверка мобильной адаптивности не удалась: ${
					error instanceof Error ? error.message : 'Неизвестная ошибка'
				}`,
				recommendation:
					'Убедитесь, что сайт доступен и стабильно работает в мобильных браузерах',
			})
			return this.createResult(0, issues)
		} finally {
			if (browser) {
				await browser.close().catch(console.error)
			}
		}
	}
}
